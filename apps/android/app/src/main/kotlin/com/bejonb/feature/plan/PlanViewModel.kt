package com.bejonb.feature.plan

import androidx.lifecycle.viewModelScope
import com.bejonb.core.edition.ContentLocalizer
import com.bejonb.core.edition.PassThroughContentLocalizer
import com.bejonb.core.mvi.BaseViewModel
import com.bejonb.data.calendar.DeviceCalendarRepository
import com.bejonb.data.preferences.BejonbPreferences
import com.bejonb.data.preferences.BejonbSettings
import com.bejonb.data.sync.BatchMoveRequest
import com.bejonb.data.sync.BatchMoveUndoState
import com.bejonb.data.sync.BejonbRepository
import com.bejonb.data.sync.ToggleUndoState
import com.bejonb.domain.date.JalaliCalendar
import com.bejonb.domain.engine.BurnupPoint
import com.bejonb.domain.engine.LogbookGroup
import com.bejonb.domain.engine.PlanDayGroup
import com.bejonb.domain.engine.PlanSection
import com.bejonb.domain.engine.PlanSections
import com.bejonb.domain.engine.PlanTimeframe
import com.bejonb.domain.engine.RecurrenceEditScope
import com.bejonb.domain.engine.RecurrenceEngine
import com.bejonb.domain.engine.ResolvedStudyOccurrence
import com.bejonb.domain.engine.TriageCandidate
import com.bejonb.domain.engine.UniversalPlanEngine
import com.bejonb.domain.model.AppError
import com.bejonb.domain.model.DayOverride
import com.bejonb.domain.model.ExternalCalendarEvent
import com.bejonb.domain.model.GoalEvent
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.StudyItemStatus
import com.bejonb.domain.model.StudyPlan
import com.bejonb.domain.model.Subject
import com.bejonb.domain.text.bidiIsolate
import com.bejonb.domain.text.toPersianDigits
import com.bejonb.feature.today.UniversalBacklogDecision
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.onStart
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.util.UUID

internal const val CAP_STEP_MINUTES = 15
internal const val CAP_MAX_MINUTES = 1440
private const val DEFAULT_CAP_MINUTES = PlanSections.DEFAULT_DAILY_CAP_MINUTES

enum class PlanViewMode {
    LIST,
    CALENDAR,
    KANBAN,
    REVIEW,
}

data class DayLoad(
    val plannedMinutes: Int,
    val completedMinutes: Int,
    val capMinutes: Int,
) {
    val isOverloaded: Boolean get() = plannedMinutes > 0 && plannedMinutes > capMinutes
    val isDone: Boolean get() = plannedMinutes > 0 && completedMinutes >= plannedMinutes
    val progress: Float
        get() = if (plannedMinutes <= 0) 0f else (completedMinutes.toFloat() / plannedMinutes).coerceIn(0f, 1f)
}

data class PlanUiState(
    val selectedDate: LocalDate = LocalDate.now(),
    val today: LocalDate = LocalDate.now(),
    val timeframe: PlanTimeframe = PlanTimeframe.TODAY,
    val viewMode: PlanViewMode = PlanViewMode.LIST,
    val section: PlanSection = PlanSection.DAY,
    val upcomingStart: LocalDate = LocalDate.now().plusDays(1),
    val logbookEnd: LocalDate = LocalDate.now(),
    val selectedSubjectId: String? = null,
    val subjects: List<Subject> = emptyList(),
    val goals: List<GoalEvent> = emptyList(),
    val timeframeItems: List<ResolvedStudyOccurrence> = emptyList(),
    val overdueItems: List<ResolvedStudyOccurrence> = emptyList(),
    val triageCandidates: List<TriageCandidate> = emptyList(),
    val selectedDateItems: List<ResolvedStudyOccurrence> = emptyList(),
    val dayGroups: List<PlanDayGroup> = emptyList(),
    val upcomingGroups: List<PlanDayGroup> = emptyList(),
    val monthGroups: List<PlanDayGroup> = emptyList(),
    val logbookGroups: List<LogbookGroup> = emptyList(),
    val inboxItems: List<ResolvedStudyOccurrence> = emptyList(),
    val allItemsCount: Int = 0,
    val hasFrameItems: Boolean = false,
    val dayLoads: Map<String, DayLoad> = emptyMap(),
    val dayOverrides: Map<String, DayOverride> = emptyMap(),
    val completionsMap: Map<Pair<String, String>, ItemCompletion> = emptyMap(),
    val examByDate: Map<String, String> = emptyMap(),
    val selectedDateEvents: List<ExternalCalendarEvent> = emptyList(),
    val calendarEventDates: Set<String> = emptySet(),
    val burnup: List<BurnupPoint> = emptyList(),
    val activePlan: StudyPlan? = null,
    val isLoading: Boolean = true,
) {
    val isBaseMode: Boolean
        get() = viewMode == PlanViewMode.LIST && timeframe == PlanTimeframe.TODAY && section != PlanSection.LOGBOOK

    val isInboxSection: Boolean
        get() = isBaseMode && section == PlanSection.INBOX

    val activeSubjectName: String?
        get() = selectedSubjectId?.let { id -> subjects.firstOrNull { it.id == id }?.name }
}

sealed interface PlanIntent {
    data class SelectDate(val date: LocalDate) : PlanIntent
    data class SetTimeframe(val timeframe: PlanTimeframe) : PlanIntent
    data class SetViewMode(val viewMode: PlanViewMode) : PlanIntent
    data class SetSection(val section: PlanSection) : PlanIntent
    data object ReturnToBaseList : PlanIntent
    data class StepUpcoming(val deltaWeeks: Int) : PlanIntent
    data class StepLogbook(val deltaMonths: Int) : PlanIntent
    data class StepRange(val direction: Int) : PlanIntent
    data class SetUpcomingStart(val date: LocalDate) : PlanIntent
    data class SetLogbookEnd(val date: LocalDate) : PlanIntent
    data object RefreshToday : PlanIntent
    data class SelectSubjectFilter(val subjectId: String?) : PlanIntent
    data class UpdateDayCap(val localDate: String, val capMinutes: Int?) : PlanIntent
    data class ToggleItem(val itemId: String, val occurrenceKey: String, val completed: Boolean) : PlanIntent
    data class UndoToggleItem(val undo: ToggleUndoState) : PlanIntent
    data class AdvanceKanbanStatus(val itemId: String) : PlanIntent
    data class SetKanbanStatus(val itemId: String, val status: StudyItemStatus) : PlanIntent
    data class UndoStatusChange(val itemId: String, val previousStatus: StudyItemStatus) : PlanIntent
    data class MoveItem(val itemId: String, val targetDate: String?) : PlanIntent
    data class MoveItems(val itemIds: Set<String>, val targetDate: String?) : PlanIntent
    data class ApplyBatchMoves(
        val requests: List<BatchMoveRequest>,
        val isRecovery: Boolean = false,
    ) : PlanIntent
    data class UndoBatchMoves(val undo: BatchMoveUndoState) : PlanIntent
    data object MoveOverdueToToday : PlanIntent
    data class ApplyBacklogDecisions(val decisions: List<UniversalBacklogDecision>) : PlanIntent
    data class UndoBacklogDecisions(
        val moves: List<Pair<String, String?>>,
        val completed: List<Pair<String, String>>,
    ) : PlanIntent
    data class UndoMove(val itemId: String, val previousDate: String?) : PlanIntent
    data class UndoBatchMove(val moves: List<Pair<String, String?>>) : PlanIntent
    data class UndoDayCap(val localDate: String, val previousCapMinutes: Int?) : PlanIntent
    data class SaveItem(val item: StudyItem) : PlanIntent
    data class SaveRecurringScoped(
        val edited: StudyItem,
        val occurrenceDate: LocalDate,
        val scope: RecurrenceEditScope,
    ) : PlanIntent
    data class DeleteItem(val itemId: String) : PlanIntent
    data class DeleteRecurringScoped(
        val itemId: String,
        val occurrenceDate: LocalDate,
        val scope: RecurrenceEditScope,
    ) : PlanIntent
    data class SkipOccurrence(val item: StudyItem, val occurrenceDate: LocalDate) : PlanIntent
    data class SaveSubject(val subject: Subject) : PlanIntent
    data class SaveGoal(val goal: GoalEvent) : PlanIntent
    data class DeleteGoal(val goalId: String) : PlanIntent
}

sealed interface PlanEffect {
    data class ShowMessage(val text: String) : PlanEffect
    data class ShowError(val error: AppError) : PlanEffect
    data class ShowUndo(val text: String, val itemId: String, val previousDate: String?) : PlanEffect
    data class ShowBatchUndo(val text: String, val moves: List<Pair<String, String?>>) : PlanEffect
    data class ShowBatchMoveUndo(val text: String, val undo: BatchMoveUndoState) : PlanEffect
    data class ShowToggleUndo(val text: String, val undo: ToggleUndoState) : PlanEffect
    data class ShowStatusUndo(val text: String, val itemId: String, val previousStatus: StudyItemStatus) : PlanEffect
    data class ShowCapUndo(val text: String, val localDate: String, val previousCapMinutes: Int?) : PlanEffect
    data class ShowBacklogUndo(
        val text: String,
        val moves: List<Pair<String, String?>>,
        val completed: List<Pair<String, String>>,
    ) : PlanEffect
}

class PlanViewModel(
    private val repository: BejonbRepository,
    private val localizer: ContentLocalizer = PassThroughContentLocalizer,
    private val calendarRepository: DeviceCalendarRepository? = null,
    private val prefs: BejonbPreferences? = null,
) : BaseViewModel<PlanUiState, PlanIntent, PlanEffect>(PlanUiState()) {

    private val currentToday = MutableStateFlow(LocalDate.now())
    private val selectedDate = MutableStateFlow(currentToday.value)
    private val timeframe = MutableStateFlow(PlanTimeframe.TODAY)
    private val viewMode = MutableStateFlow(PlanViewMode.LIST)
    private val section = MutableStateFlow(PlanSection.DAY)
    private val upcomingStart = MutableStateFlow(currentToday.value.plusDays(1))
    private val logbookEnd = MutableStateFlow(currentToday.value)
    private val subjectFilter = MutableStateFlow<String?>(null)

    init {
        val dataFlow = combine(
            repository.subjects,
            repository.studyItems,
            repository.completionsMap,
            repository.goalEvents,
            repository.activePlan,
        ) { subjects, items, completions, goals, plan ->
            DataBundle(subjects, items, completions, goals, plan)
        }
        val sectionFlow = combine(
            section,
            upcomingStart,
            logbookEnd,
            currentToday,
        ) { sec, upStart, logEnd, today ->
            SectionBundle(sec, upStart, logEnd, today)
        }
        val uiControlFlow = combine(
            selectedDate,
            timeframe,
            viewMode,
            subjectFilter,
            repository.dayOverridesMap,
        ) { date, tf, mode, subId, overrides ->
            ControlBundle(date, tf, mode, subId, overrides)
        }
        val settingsFlow = prefs?.settings ?: flowOf(BejonbSettings())
        val calChangesFlow = calendarRepository?.observeCalendarChanges()?.onStart { emit(Unit) } ?: flowOf(Unit)

        combine(dataFlow, uiControlFlow, sectionFlow, settingsFlow, calChangesFlow) { data, ctrl, sec, settings, _ ->
            buildPlanState(data, ctrl, sec, settings)
        }.onEach { next -> updateState { next } }.launchIn(viewModelScope)
    }

    private suspend fun buildPlanState(
        data: DataBundle,
        ctrl: ControlBundle,
        sec: SectionBundle,
        settings: BejonbSettings,
    ): PlanUiState {
        val localizedSubjects = data.subjects
            .filter { !it.isArchived && it.deletedAt == null }
            .map { it.copy(name = localizer.localizeSubject(it.name)) }
        val subjectMap = localizedSubjects.associateBy { it.id }
        val localizedItems = data.items
            .filter { it.deletedAt == null && !it.isArchived }
            .map { it.copy(title = localizer.localizeTaskTitle(it.title)) }

        val today = sec.today
        val filterId = ctrl.subjectId?.takeIf { id -> localizedSubjects.any { it.id == id } }
        val filteredItems = if (filterId == null) {
            localizedItems
        } else {
            localizedItems.filter { it.subjectId == filterId }
        }

        val todayIso = today.toString()
        val overdueItems = filteredItems
            .asSequence()
            .filter { !it.isRecurring && it.scheduledDate != null && it.scheduledDate!! < todayIso }
            .mapNotNull { item ->
                val dateKey = item.scheduledDate ?: return@mapNotNull null
                val comp = data.completions[item.id to ItemCompletion.ONCE]?.takeIf { it.deletedAt == null }
                val done = comp?.done == true || item.status == StudyItemStatus.DONE
                if (done) return@mapNotNull null
                ResolvedStudyOccurrence(
                    item = item,
                    subject = item.subjectId?.let { subjectMap[it] },
                    occurrenceDate = dateKey,
                    occurrenceKey = ItemCompletion.ONCE,
                    done = false,
                    actualMinutes = comp?.actualMinutes ?: 0,
                )
            }
            .sortedWith(compareBy({ it.occurrenceDate }, { it.item.priority.level }, { it.item.sortOrder }, { it.item.id }))
            .toList()

        // Triage suggestions always evaluate unfiltered whole-day capacities across 7 days (C12).
        val triageCandidates = PlanSections.overdueAndCapacityCandidates(
            today = today,
            items = localizedItems,
            completions = data.completions,
            subjects = subjectMap,
            overrides = ctrl.overrides,
            defaultCapMinutes = DEFAULT_CAP_MINUTES,
        )

        val overdueKeys = overdueItems.map { it.item.id to it.occurrenceKey }.toSet()
        val timeframeRaw = if (ctrl.timeframe == PlanTimeframe.ALL_AND_INBOX) {
            PlanSections.allItems(ctrl.date, filteredItems, data.completions, subjectMap, null)
        } else {
            UniversalPlanEngine.computeTimeframeItems(
                scope = ctrl.timeframe,
                anchorDate = ctrl.date,
                items = filteredItems,
                completions = data.completions,
                subjects = subjectMap,
            )
        }
        val timeframeItems = timeframeRaw
            .filterNot { (it.item.id to it.occurrenceKey) in overdueKeys }
            .sortedWith(
                compareBy<ResolvedStudyOccurrence>(
                    { it.occurrenceDate },
                    { it.done },
                    { it.item.scheduledTime ?: "99:99" },
                    { it.item.priority.level },
                ),
            )

        // Check whether ANY item (ignoring group filter) matched the current frame for accurate empty-state copy.
        val hasFrameItems = if (filterId == null) {
            timeframeItems.isNotEmpty()
        } else if (ctrl.timeframe == PlanTimeframe.ALL_AND_INBOX) {
            localizedItems.isNotEmpty()
        } else {
            UniversalPlanEngine.computeTimeframeItems(
                scope = ctrl.timeframe,
                anchorDate = ctrl.date,
                items = localizedItems,
                completions = data.completions,
                subjects = subjectMap,
            ).isNotEmpty()
        }

        val selectedDayGroup = PlanSections.buildDayGroup(
            date = ctrl.date,
            activeItems = localizedItems,
            completions = data.completions,
            subjects = subjectMap,
            overrides = ctrl.overrides,
            subjectFilterId = filterId,
            defaultCapMinutes = DEFAULT_CAP_MINUTES,
        )

        val monthGroups = PlanSections.monthDays(
            anchorDate = ctrl.date,
            items = localizedItems,
            completions = data.completions,
            subjects = subjectMap,
            overrides = ctrl.overrides,
            subjectFilterId = filterId,
            defaultCapMinutes = DEFAULT_CAP_MINUTES,
        )

        val dayGroups = when (ctrl.timeframe) {
            PlanTimeframe.TODAY -> listOf(selectedDayGroup)
            PlanTimeframe.WEEK -> {
                val irWd = (ctrl.date.dayOfWeek.value + 1) % 7
                val weekStart = ctrl.date.minusDays(irWd.toLong())
                PlanSections.upcomingDays(
                    startDate = weekStart,
                    count = 7,
                    items = localizedItems,
                    completions = data.completions,
                    subjects = subjectMap,
                    overrides = ctrl.overrides,
                    subjectFilterId = filterId,
                    defaultCapMinutes = DEFAULT_CAP_MINUTES,
                )
            }
            PlanTimeframe.MONTH -> monthGroups
            PlanTimeframe.ALL_AND_INBOX -> {
                val byDate = LinkedHashMap<LocalDate, MutableList<ResolvedStudyOccurrence>>()
                timeframeRaw.forEach { occ ->
                    if (occ.occurrenceDate.isNotBlank()) {
                        val parsed = runCatching { LocalDate.parse(occ.occurrenceDate) }.getOrNull() ?: return@forEach
                        byDate.getOrPut(parsed) { ArrayList() }.add(occ)
                    }
                }
                byDate.entries.sortedBy { it.key }.map { (d, rows) ->
                    val snap = UniversalPlanEngine.computeDaySnapshot(
                        date = d,
                        items = localizedItems,
                        completions = data.completions,
                        subjects = subjectMap,
                        dayOverride = ctrl.overrides[d.toString()],
                        defaultDailyCapMinutes = DEFAULT_CAP_MINUTES,
                    )
                    PlanDayGroup(
                        date = d,
                        rows = rows,
                        plannedMinutes = snap.plannedMinutes,
                        completedMinutes = snap.completedMinutes,
                        capMinutes = snap.dailyCapMinutes,
                    )
                }
            }
        }

        val upcomingGroups = PlanSections.upcomingDays(
            startDate = sec.upcomingStart,
            count = 7,
            items = localizedItems,
            completions = data.completions,
            subjects = subjectMap,
            overrides = ctrl.overrides,
            subjectFilterId = filterId,
            defaultCapMinutes = DEFAULT_CAP_MINUTES,
        )

        val logbookGroups = if (ctrl.viewMode == PlanViewMode.LIST && sec.section == PlanSection.LOGBOOK) {
            PlanSections.logbookGroups(
                endDate = sec.logbookEnd,
                days = 30,
                items = localizedItems,
                completions = data.completions,
                subjects = subjectMap,
                subjectFilterId = filterId,
                includeUndated = sec.logbookEnd == today,
            )
        } else {
            emptyList()
        }

        // Canonical ItemCompletion.ONCE key (fixes legacy "inbox" key mismatch).
        val inboxItems = PlanSections.inboxItems(
            items = localizedItems,
            completions = data.completions,
            subjects = subjectMap,
            subjectFilterId = filterId,
            includeDone = false,
        )

        val startRange = data.plan?.let { runCatching { LocalDate.parse(it.startDate) }.getOrNull() }
            ?: today.minusDays(14)
        val endRange = data.plan?.let { runCatching { LocalDate.parse(it.endDate) }.getOrNull() }
            ?: today.plusDays(45)

        val dayLoads = buildMap {
            monthGroups.forEach { g ->
                put(g.date.toString(), DayLoad(g.plannedMinutes, g.completedMinutes, g.capMinutes))
            }
            var cursor = startRange
            var guard = 0
            while (!cursor.isAfter(endRange) && guard < 120) {
                val iso = cursor.toString()
                if (!containsKey(iso)) {
                    val snap = UniversalPlanEngine.computeDaySnapshot(
                        date = cursor,
                        items = localizedItems,
                        completions = data.completions,
                        subjects = subjectMap,
                        dayOverride = ctrl.overrides[iso],
                        defaultDailyCapMinutes = DEFAULT_CAP_MINUTES,
                    )
                    put(iso, DayLoad(snap.plannedMinutes, snap.completedMinutes, snap.dailyCapMinutes))
                }
                cursor = cursor.plusDays(1)
                guard++
            }
        }

        val examByDate = data.goals.associate { it.targetDate to it.title }
        val burnup = if (data.plan != null && data.plan.startDate == data.plan.endDate) {
            emptyList()
        } else {
            UniversalPlanEngine.computeUniversalBurnup(
                today = today,
                activePlan = data.plan,
                items = localizedItems,
                completions = data.completions,
            )
        }

        val calRangeStart = monthGroups.firstOrNull()?.date?.let { minOf(it, startRange) } ?: startRange
        val calRangeEnd = monthGroups.lastOrNull()?.date?.let { maxOf(it, endRange) } ?: endRange
        val allCalEvents = if (calendarRepository != null && settings.calendarSyncEnabled && settings.selectedCalendarIds.isNotEmpty()) {
            calendarRepository.getEventsInRange(calRangeStart, calRangeEnd, settings.selectedCalendarIds)
        } else {
            emptyList()
        }
        val zone = ZoneId.systemDefault()
        val selectedEvents = allCalEvents.filter { ev ->
            val evStart = Instant.ofEpochMilli(ev.startEpochMillis).atZone(zone).toLocalDate()
            val evEnd = Instant.ofEpochMilli((ev.endEpochMillis - 1L).coerceAtLeast(ev.startEpochMillis)).atZone(zone).toLocalDate()
            !ctrl.date.isBefore(evStart) && !ctrl.date.isAfter(evEnd)
        }
        val calEventDates = allCalEvents.map { ev ->
            Instant.ofEpochMilli(ev.startEpochMillis).atZone(zone).toLocalDate().toString()
        }.toSet()

        return PlanUiState(
            selectedDate = ctrl.date,
            today = today,
            timeframe = ctrl.timeframe,
            viewMode = ctrl.viewMode,
            section = sec.section,
            upcomingStart = sec.upcomingStart,
            logbookEnd = sec.logbookEnd,
            selectedSubjectId = filterId,
            subjects = localizedSubjects,
            goals = data.goals,
            timeframeItems = timeframeItems,
            overdueItems = overdueItems,
            triageCandidates = triageCandidates,
            selectedDateItems = selectedDayGroup.rows,
            dayGroups = dayGroups,
            upcomingGroups = upcomingGroups,
            monthGroups = monthGroups,
            logbookGroups = logbookGroups,
            inboxItems = inboxItems,
            allItemsCount = localizedItems.size,
            hasFrameItems = hasFrameItems,
            dayLoads = dayLoads,
            dayOverrides = ctrl.overrides,
            completionsMap = data.completions,
            examByDate = examByDate,
            selectedDateEvents = selectedEvents,
            calendarEventDates = calEventDates,
            burnup = burnup,
            activePlan = data.plan,
            isLoading = false,
        )
    }

    override fun onIntent(intent: PlanIntent) {
        when (intent) {
            is PlanIntent.SelectDate -> selectedDate.value = intent.date
            is PlanIntent.SetTimeframe -> timeframe.value = intent.timeframe
            is PlanIntent.SetViewMode -> viewMode.value = intent.viewMode
            is PlanIntent.SetSection -> {
                viewMode.value = PlanViewMode.LIST
                if (intent.section != PlanSection.LOGBOOK) {
                    timeframe.value = PlanTimeframe.TODAY
                }
                section.value = intent.section
            }
            PlanIntent.ReturnToBaseList -> {
                viewMode.value = PlanViewMode.LIST
                timeframe.value = PlanTimeframe.TODAY
                section.value = PlanSection.DAY
            }
            is PlanIntent.StepUpcoming -> {
                val min = currentToday.value.plusDays(1)
                val next = upcomingStart.value.plusDays(intent.deltaWeeks * 7L)
                upcomingStart.value = if (next.isBefore(min)) min else next
            }
            is PlanIntent.StepLogbook -> {
                val max = currentToday.value
                val next = logbookEnd.value.plusDays(intent.deltaMonths * 30L)
                logbookEnd.value = if (next.isAfter(max)) max else next
            }
            is PlanIntent.StepRange -> {
                val dir = intent.direction
                when {
                    viewMode.value == PlanViewMode.CALENDAR || timeframe.value == PlanTimeframe.MONTH -> {
                        selectedDate.value = PlanSections.shiftJalaliMonthClamped(selectedDate.value, dir)
                    }
                    timeframe.value == PlanTimeframe.WEEK -> {
                        selectedDate.value = selectedDate.value.plusDays(dir * 7L)
                    }
                    timeframe.value == PlanTimeframe.TODAY -> {
                        selectedDate.value = selectedDate.value.plusDays(dir.toLong())
                    }
                }
            }
            is PlanIntent.SetUpcomingStart -> {
                val min = currentToday.value.plusDays(1)
                upcomingStart.value = if (intent.date.isBefore(min)) min else intent.date
            }
            is PlanIntent.SetLogbookEnd -> {
                val max = currentToday.value
                logbookEnd.value = if (intent.date.isAfter(max)) max else intent.date
            }
            PlanIntent.RefreshToday -> {
                val nowDate = LocalDate.now()
                val prevToday = currentToday.value
                if (nowDate != prevToday) {
                    if (selectedDate.value == prevToday) selectedDate.value = nowDate
                    if (upcomingStart.value.isBefore(nowDate.plusDays(1))) {
                        upcomingStart.value = nowDate.plusDays(1)
                    }
                    if (logbookEnd.value == prevToday) logbookEnd.value = nowDate
                    currentToday.value = nowDate
                }
            }
            is PlanIntent.SelectSubjectFilter -> subjectFilter.value = intent.subjectId
            is PlanIntent.UpdateDayCap -> launchGuarded {
                val previous = state.value.dayOverrides[intent.localDate]?.customCapMinutes
                val currentMax = maxOf(CAP_MAX_MINUTES, previous ?: 0)
                val normalized = intent.capMinutes?.coerceIn(0, currentMax)
                repository.updateDayCap(intent.localDate, normalized)
                val msg = if (normalized == null) "ظرفیت روز به پیش‌فرض برگشت" else "ظرفیت روز ذخیره شد"
                emitEffect(PlanEffect.ShowCapUndo(msg, intent.localDate, previous))
            }
            is PlanIntent.UndoDayCap -> launchGuarded {
                repository.updateDayCap(intent.localDate, intent.previousCapMinutes)
            }
            is PlanIntent.ToggleItem -> launchGuarded {
                val undo = repository.toggleItemCompletionWithUndo(
                    itemId = intent.itemId,
                    occurrenceKey = intent.occurrenceKey,
                    completed = intent.completed,
                )
                if (undo != null) {
                    emitEffect(
                        PlanEffect.ShowToggleUndo(
                            text = if (intent.completed) "وظیفه انجام شد" else "وظیفه به انجام‌نشده برگشت",
                            undo = undo,
                        ),
                    )
                }
            }
            is PlanIntent.UndoToggleItem -> launchGuarded {
                repository.restoreToggleUndo(intent.undo)
            }
            is PlanIntent.AdvanceKanbanStatus -> launchGuarded {
                val item = repository.studyItems.first().firstOrNull { it.id == intent.itemId } ?: return@launchGuarded
                if (item.isRecurring) return@launchGuarded
                val prev = item.status
                val nextStatus = prev.nextBoardStatus()
                repository.updateItemStatus(item.id, nextStatus)
                emitEffect(PlanEffect.ShowStatusUndo("وضعیت وظیفه تغییر کرد", item.id, prev))
            }
            is PlanIntent.SetKanbanStatus -> launchGuarded {
                val item = repository.studyItems.first().firstOrNull { it.id == intent.itemId } ?: return@launchGuarded
                if (item.isRecurring || item.status == intent.status) return@launchGuarded
                val prev = item.status
                repository.updateItemStatus(item.id, intent.status)
                emitEffect(PlanEffect.ShowStatusUndo("وضعیت وظیفه تغییر کرد", item.id, prev))
            }
            is PlanIntent.UndoStatusChange -> launchGuarded {
                repository.updateItemStatus(intent.itemId, intent.previousStatus)
            }
            is PlanIntent.MoveItem -> launchGuarded {
                val item = repository.studyItems.first().firstOrNull { it.id == intent.itemId } ?: return@launchGuarded
                val prevDate = item.scheduledDate
                if (prevDate == intent.targetDate) return@launchGuarded
                repository.moveItemToDate(intent.itemId, intent.targetDate)
                val targetLabel = intent.targetDate?.let {
                    JalaliCalendar.formatShort(LocalDate.parse(it))
                } ?: "صندوق ورودی"
                emitEffect(
                    PlanEffect.ShowUndo(
                        text = "«${item.title.bidiIsolate()}» به $targetLabel منتقل شد",
                        itemId = intent.itemId,
                        previousDate = prevDate,
                    ),
                )
            }
            is PlanIntent.MoveItems -> launchGuarded {
                if (intent.itemIds.isEmpty()) return@launchGuarded
                val allItems = repository.studyItems.first().associateBy { it.id }
                val moves = intent.itemIds.mapNotNull { id ->
                    val item = allItems[id] ?: return@mapNotNull null
                    if (item.scheduledDate == intent.targetDate) return@mapNotNull null
                    repository.moveItemToDate(id, intent.targetDate)
                    id to item.scheduledDate
                }
                if (moves.isEmpty()) return@launchGuarded
                val targetLabel = intent.targetDate?.let {
                    JalaliCalendar.formatShort(LocalDate.parse(it))
                } ?: "صندوق ورودی"
                emitEffect(
                    PlanEffect.ShowBatchUndo(
                        text = "${moves.size.toPersianDigits()} وظیفه به $targetLabel منتقل شد",
                        moves = moves,
                    ),
                )
            }
            is PlanIntent.ApplyBatchMoves -> launchGuarded {
                if (intent.requests.isEmpty()) return@launchGuarded
                if (intent.isRecovery) {
                    val currentCandidates = state.value.triageCandidates
                    val allMatch = intent.requests.all { req ->
                        currentCandidates.any { c ->
                            c.occurrence.item.id == req.itemId &&
                                c.occurrence.occurrenceDate == req.fromDate &&
                                c.suggestedDate?.toString() == req.toDate
                        }
                    }
                    if (!allMatch) {
                        emitEffect(PlanEffect.ShowMessage("پیشنهادها تغییر کردند. دوباره بررسی کن."))
                        return@launchGuarded
                    }
                }
                repository.applyBatchMove(intent.requests)
                    .onSuccess { undo ->
                        val msg = if (intent.isRecovery) "ساماندهی انجام شد" else "انتقال گروهی انجام شد"
                        emitEffect(PlanEffect.ShowBatchMoveUndo(msg, undo))
                    }
                    .onFailure {
                        emitEffect(PlanEffect.ShowMessage("انتقال انجام نشد. دوباره تلاش کن."))
                    }
            }
            is PlanIntent.UndoBatchMoves -> launchGuarded {
                repository.restoreBatchMove(intent.undo)
            }
            is PlanIntent.ApplyBacklogDecisions -> launchGuarded {
                val moves = mutableListOf<Pair<String, String?>>()
                val completed = mutableListOf<Pair<String, String>>()
                for (decision in intent.decisions) {
                    val occ = decision.occurrence
                    when (decision) {
                        is UniversalBacklogDecision.Move -> {
                            if (occ.item.scheduledDate != decision.targetDate) {
                                repository.moveItemToDate(occ.item.id, decision.targetDate)
                                moves += occ.item.id to occ.item.scheduledDate
                            }
                        }
                        is UniversalBacklogDecision.MarkDone -> {
                            repository.toggleItemCompletion(occ.item.id, occ.occurrenceKey, true)
                            completed += occ.item.id to occ.occurrenceKey
                        }
                    }
                }
                if (moves.isNotEmpty() || completed.isNotEmpty()) {
                    emitEffect(
                        PlanEffect.ShowBacklogUndo(
                            text = "${intent.decisions.size.toPersianDigits()} وظیفه به‌روزرسانی شد",
                            moves = moves,
                            completed = completed,
                        ),
                    )
                }
            }
            is PlanIntent.UndoBacklogDecisions -> launchGuarded {
                for ((itemId, key) in intent.completed) {
                    repository.toggleItemCompletion(itemId, key, false)
                }
                for ((itemId, prevDate) in intent.moves) {
                    repository.moveItemToDate(itemId, prevDate)
                }
            }
            PlanIntent.MoveOverdueToToday -> launchGuarded {
                val todayStr = LocalDate.now().toString()
                val overdue = state.value.overdueItems
                if (overdue.isEmpty()) return@launchGuarded
                val moves = overdue.map { occ ->
                    repository.moveItemToDate(occ.item.id, todayStr)
                    occ.item.id to occ.item.scheduledDate
                }
                emitEffect(
                    PlanEffect.ShowBatchUndo(
                        text = "${moves.size.toPersianDigits()} وظیفه عقب‌افتاده به امروز منتقل شد",
                        moves = moves,
                    ),
                )
            }
            is PlanIntent.UndoMove -> launchGuarded {
                repository.moveItemToDate(intent.itemId, intent.previousDate)
            }
            is PlanIntent.UndoBatchMove -> launchGuarded {
                intent.moves.forEach { (id, prevDate) ->
                    repository.moveItemToDate(id, prevDate)
                }
            }
            is PlanIntent.SaveItem -> launchGuarded {
                repository.upsertStudyItem(intent.item)
                emitEffect(PlanEffect.ShowMessage("ذخیره شد"))
            }
            is PlanIntent.SaveRecurringScoped -> launchGuarded {
                val original = repository.studyItems.first().firstOrNull { it.id == intent.edited.id }
                if (original == null) {
                    repository.upsertStudyItem(intent.edited)
                } else {
                    val itemsToSave = RecurrenceEngine.applyScopedEdit(
                        original = original,
                        edited = intent.edited,
                        occurrenceDate = intent.occurrenceDate,
                        scope = intent.scope,
                        newItemId = "item-${UUID.randomUUID()}",
                        nowMs = System.currentTimeMillis(),
                    )
                    itemsToSave.forEach { repository.upsertStudyItem(it) }
                }
                emitEffect(PlanEffect.ShowMessage("ذخیره شد"))
            }
            is PlanIntent.DeleteItem -> launchGuarded {
                repository.deleteStudyItem(intent.itemId)
                emitEffect(PlanEffect.ShowMessage("حذف شد"))
            }
            is PlanIntent.DeleteRecurringScoped -> launchGuarded {
                val original = repository.studyItems.first().firstOrNull { it.id == intent.itemId } ?: return@launchGuarded
                val updated = RecurrenceEngine.applyScopedDelete(
                    item = original,
                    occurrenceDate = intent.occurrenceDate,
                    scope = intent.scope,
                    nowMs = System.currentTimeMillis(),
                )
                repository.upsertStudyItem(updated)
                val msg = when (intent.scope) {
                    RecurrenceEditScope.THIS_ONLY -> "فقط همین نوبت حذف شد"
                    RecurrenceEditScope.THIS_AND_FUTURE -> "این نوبت و بعدی‌ها حذف شدند"
                    RecurrenceEditScope.ALL -> "همه‌ی موارد حذف شدند"
                }
                emitEffect(PlanEffect.ShowMessage(msg))
            }
            is PlanIntent.SkipOccurrence -> launchGuarded {
                val updated = RecurrenceEngine.skipOccurrence(intent.item, intent.occurrenceDate)
                    .copy(updatedAt = System.currentTimeMillis())
                repository.upsertStudyItem(updated)
                emitEffect(PlanEffect.ShowMessage("فقط همین نوبت رد شد"))
            }
            is PlanIntent.SaveSubject -> launchGuarded {
                repository.upsertSubject(intent.subject)
            }
            is PlanIntent.SaveGoal -> launchGuarded {
                repository.upsertGoalEvent(intent.goal)
            }
            is PlanIntent.DeleteGoal -> launchGuarded {
                repository.deleteGoalEvent(intent.goalId)
            }
        }
    }

    private data class DataBundle(
        val subjects: List<Subject>,
        val items: List<StudyItem>,
        val completions: Map<Pair<String, String>, ItemCompletion>,
        val goals: List<GoalEvent>,
        val plan: StudyPlan?,
    )

    private data class SectionBundle(
        val section: PlanSection,
        val upcomingStart: LocalDate,
        val logbookEnd: LocalDate,
        val today: LocalDate,
    )

    private data class ControlBundle(
        val date: LocalDate,
        val timeframe: PlanTimeframe,
        val viewMode: PlanViewMode,
        val subjectId: String?,
        val overrides: Map<String, DayOverride>,
    )
}
