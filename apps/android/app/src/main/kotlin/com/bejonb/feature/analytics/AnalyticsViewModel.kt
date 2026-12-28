package com.bejonb.feature.analytics

import androidx.lifecycle.viewModelScope
import com.bejonb.core.edition.ContentLocalizer
import com.bejonb.core.edition.EditionConfig
import com.bejonb.core.edition.ExternalScoreSummary
import com.bejonb.core.edition.PassThroughContentLocalizer
import com.bejonb.core.mvi.BaseViewModel
import com.bejonb.data.preferences.BejonbPreferences
import com.bejonb.data.preferences.BejonbSettings
import com.bejonb.data.sync.BejonbRepository
import com.bejonb.domain.date.JalaliCalendar
import com.bejonb.domain.engine.StudyRhythmEngine
import com.bejonb.domain.engine.StudyStoryData
import com.bejonb.domain.engine.StudyStoryEngine
import com.bejonb.domain.engine.StudyRhythmReport
import com.bejonb.domain.engine.UniversalPlanEngine
import com.bejonb.domain.engine.WeeklyInsightEngine
import com.bejonb.domain.engine.WeeklyReflectionSummary
import com.bejonb.domain.model.AppError
import com.bejonb.domain.model.DistractionSummary
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.MockResult
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.StudyPlan
import com.bejonb.domain.model.StudySession
import com.bejonb.domain.model.Subject
import com.bejonb.domain.model.SubjectSummary
import com.bejonb.system.DistractionTracker
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import java.util.UUID

data class AnalyticsUiState(
    val hasUsagePermission: Boolean = false,
    val distraction: DistractionSummary = DistractionSummary(LocalDate.now().toString(), 0, emptyList()),
    val todayStudyMinutes: Int = 0,
    val overallDoneTasks: Int = 0,
    val overallTotalTasks: Int = 0,
    val overallDoneMinutes: Int = 0,
    val overallTotalMinutes: Int = 0,
    val externalScore: ExternalScoreSummary? = null,
    val enableExternalScore: Boolean = false,
    val mocks: List<MockResult> = emptyList(),
    val subjects: List<SubjectSummary> = emptyList(),
    val rhythm: StudyRhythmReport = StudyRhythmReport(),
    val weeklyReflection: WeeklyReflectionSummary = WeeklyReflectionSummary(0, 0, 0, emptyList()),
    val todayJalaliHeader: String = JalaliCalendar.fromLocalDate(LocalDate.now()).formatLongPersian(),
    val todayDayNumber: Int? = null,
    val totalPlanDays: Int = 0,
    val todayPhaseTitle: String = "",
    val todayDoneTasks: Int = 0,
    val todayTotalTasks: Int = 0,
    val todayPlannedMinutes: Int = 0,
    val todayDoneMinutes: Int = 0,
    val isTodayFloorComplete: Boolean = false,
    val todayTopSubjects: List<Pair<String, Int>> = emptyList(),
    val todayStory: StudyStoryData? = null,
) {
    val overallFraction: Float
        get() = if (overallTotalMinutes <= 0) 0f else (overallDoneMinutes.toFloat() / overallTotalMinutes).coerceIn(0f, 1f)
}

sealed interface AnalyticsIntent {
    data object Refresh : AnalyticsIntent
    data object RequestUsageAccess : AnalyticsIntent
    data class AddManualMock(val title: String, val scorePercent: Double) : AnalyticsIntent
}

sealed interface AnalyticsEffect {
    data class ShowMessage(val text: String) : AnalyticsEffect
    data class ShowError(val error: AppError) : AnalyticsEffect
}

class AnalyticsViewModel(
    private val repository: BejonbRepository,
    private val distractionTracker: DistractionTracker,
    private val prefs: BejonbPreferences? = null,
    private val editionConfig: EditionConfig = EditionConfig(
        isPersonal = false,
        enablePrivateSync = false,
        enableMedofast = false,
        seedPersonalPlan = false,
        defaultWorkerUrl = "",
    ),
    private val localizer: ContentLocalizer = PassThroughContentLocalizer,
) : BaseViewModel<AnalyticsUiState, AnalyticsIntent, AnalyticsEffect>(
    AnalyticsUiState(enableExternalScore = editionConfig.enableMedofast),
) {

    init {
        val settingsFlow = prefs?.settings ?: flowOf(BejonbSettings())
        val baseFlow = combine(
            repository.subjects,
            repository.studyItems,
            repository.completionsMap,
            repository.activeSessions,
            repository.activeMocks,
        ) { subjects, items, completions, sessions, mocks ->
            BaseBundle(subjects, items, completions, sessions, mocks)
        }
        combine(
            baseFlow,
            repository.activePlan,
            settingsFlow,
        ) { base, plan, settings ->
            buildAnalyticsState(base, plan, settings)
        }.onEach { updateState { it } }.launchIn(viewModelScope)

        onIntent(AnalyticsIntent.Refresh)
    }

    private fun buildAnalyticsState(
        base: BaseBundle,
        plan: StudyPlan?,
        settings: BejonbSettings,
    ): AnalyticsUiState {
        val todayDate = LocalDate.now()
        val todayIso = todayDate.toString()
        val localizedSubjects = base.subjects
            .filter { !it.isArchived }
            .map { it.copy(name = localizer.localizeSubject(it.name)) }
        val subjectMap = localizedSubjects.associateBy { it.id }
        val activeItems = base.items
            .filter { it.deletedAt == null && !it.isArchived }
            .map { it.copy(title = localizer.localizeTaskTitle(it.title)) }

        val todayStudy = base.sessions.filter { it.localDate == todayIso }.sumOf { it.durationMinutes }

        val subjectStats = UniversalPlanEngine.computeSubjectStats(
            items = activeItems,
            completions = base.completions,
            sessions = base.sessions,
            subjects = localizedSubjects,
        )
        val subjectSummaries = subjectStats.map { st ->
            SubjectSummary(
                subject = st.subject.name,
                totalTasks = st.totalTasks,
                completedTasks = st.completedTasks,
                totalMinutes = st.totalMinutes,
                completedMinutes = st.completedMinutes,
            )
        }

        val todayStory = StudyStoryEngine.build(
            date = todayDate,
            items = activeItems,
            completions = base.completions,
            sessions = base.sessions,
            subjects = localizedSubjects,
            plan = plan,
        )

        val rhythm = StudyRhythmEngine.computeUniversalRhythm(
            today = todayDate,
            completions = base.completions.values.toList(),
            sessions = base.sessions,
        )
        val weeklyReflection = WeeklyInsightEngine.analyze(
            sessions = base.sessions,
            weekStart = todayDate.minusDays(6),
            weekEnd = todayDate,
        )
        val planTotalDays = plan?.let { p ->
            val start = runCatching { LocalDate.parse(p.startDate) }.getOrNull()
            val end = runCatching { LocalDate.parse(p.endDate) }.getOrNull()
            if (start != null && end != null) ChronoUnit.DAYS.between(start, end).toInt().coerceAtLeast(0) + 1 else 0
        } ?: 0
        val planDayIdx = plan?.let { p ->
            val start = runCatching { LocalDate.parse(p.startDate) }.getOrNull() ?: return@let null
            val idx = ChronoUnit.DAYS.between(start, todayDate).toInt() + 1
            if (idx in 1..planTotalDays) idx else null
        }

        return state.value.copy(
            hasUsagePermission = distractionTracker.hasUsageAccess(),
            distraction = distractionTracker.queryTodaySummary(todayDate, settings.distractorPackages),
            todayStudyMinutes = todayStudy,
            overallDoneTasks = todayStory.overallCompletedTasks,
            overallTotalTasks = todayStory.overallTotalTasks,
            overallDoneMinutes = todayStory.overallCompletedMinutes,
            overallTotalMinutes = todayStory.overallPlannedMinutes,
            enableExternalScore = editionConfig.enableMedofast,
            mocks = base.mocks,
            subjects = subjectSummaries,
            rhythm = rhythm,
            weeklyReflection = weeklyReflection,
            todayJalaliHeader = JalaliCalendar.fromLocalDate(todayDate).formatLongPersian(),
            todayDayNumber = planDayIdx,
            totalPlanDays = planTotalDays,
            todayPhaseTitle = plan?.title.orEmpty(),
            todayDoneTasks = todayStory.completedTasks,
            todayTotalTasks = todayStory.totalTasks,
            todayPlannedMinutes = todayStory.plannedMinutes,
            todayDoneMinutes = todayStory.completedMinutes,
            isTodayFloorComplete = todayStory.isFloorComplete,
            todayTopSubjects = todayStory.topSubjects,
            todayStory = todayStory,
        )
    }

    override fun onIntent(intent: AnalyticsIntent) {
        when (intent) {
            AnalyticsIntent.Refresh -> launchGuarded {
                val pkgs = prefs?.settings?.first()?.distractorPackages ?: BejonbSettings.DEFAULT_DISTRACTORS
                val score = if (editionConfig.enableMedofast) repository.fetchExternalScore() else null
                updateState {
                    copy(
                        hasUsagePermission = distractionTracker.hasUsageAccess(),
                        distraction = distractionTracker.queryTodaySummary(monitoredPackages = pkgs),
                        externalScore = score ?: externalScore,
                    )
                }
            }
            AnalyticsIntent.RequestUsageAccess -> distractionTracker.openUsageAccessSettings()
            is AnalyticsIntent.AddManualMock -> launchGuarded {
                val safeTitle = intent.title.trim()
                if (safeTitle.isEmpty() || !intent.scorePercent.isFinite() || intent.scorePercent < 0.0 || intent.scorePercent > 100.0) {
                    emitEffect(AnalyticsEffect.ShowMessage("عنوان یا درصد آزمون معتبر نیست."))
                    return@launchGuarded
                }
                repository.saveMockResult(
                    MockResult(
                        id = UUID.randomUUID().toString(),
                        title = safeTitle,
                        localDate = LocalDate.now().toString(),
                        scorePercent = intent.scorePercent,
                        updatedAt = System.currentTimeMillis(),
                    ),
                )
                emitEffect(AnalyticsEffect.ShowMessage("نتیجه آزمون ثبت شد"))
            }
        }
    }

    private data class BaseBundle(
        val subjects: List<Subject>,
        val items: List<StudyItem>,
        val completions: Map<Pair<String, String>, ItemCompletion>,
        val sessions: List<StudySession>,
        val mocks: List<MockResult>,
    )
}
