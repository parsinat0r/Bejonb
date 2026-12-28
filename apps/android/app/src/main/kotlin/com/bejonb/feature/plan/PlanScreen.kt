package com.bejonb.feature.plan

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.ChevronLeft
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.EventAvailable
import androidx.compose.material.icons.rounded.Inbox
import androidx.compose.material.icons.rounded.Style
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.bejonb.data.sync.BatchMoveRequest
import com.bejonb.domain.date.JalaliCalendar
import com.bejonb.domain.engine.PlanSection
import com.bejonb.domain.engine.PlanSections
import com.bejonb.domain.engine.PlanTimeframe
import com.bejonb.domain.engine.RecurrenceEditScope
import com.bejonb.domain.engine.ResolvedStudyOccurrence
import com.bejonb.domain.engine.TriageReason
import com.bejonb.domain.model.GoalEvent
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.text.bidiIsolate
import com.bejonb.domain.text.toPersianDigits
import com.bejonb.feature.ai.AiAssistantSheet
import com.bejonb.feature.ai.AiAssistantViewModel
import com.bejonb.feature.common.GoalEditorSheet
import com.bejonb.feature.common.SubjectManagerSheet
import com.bejonb.feature.common.TaskEditorSheet
import com.bejonb.ui.designsystem.BejonbDatePickerDialog
import com.bejonb.ui.designsystem.BejonbHaptics
import com.bejonb.ui.designsystem.BejonbShapes
import com.bejonb.ui.designsystem.LocalBejonbBottomContentInset
import com.bejonb.ui.designsystem.tabular
import kotlinx.coroutines.delay
import org.koin.androidx.compose.koinViewModel
import java.time.LocalDate

@Composable
fun PlanRoute(
    viewModel: PlanViewModel,
    onOpenSettings: () -> Unit,
    onShowMessage: (String) -> Unit,
    onShowUndo: (String, () -> Unit) -> Unit,
    reviewBoxEnabled: Boolean = false,
    onStartFocus: ((ResolvedStudyOccurrence) -> Unit)? = null,
    onStartPomodoro: ((ResolvedStudyOccurrence) -> Unit)? = null,
    reviewContent: @Composable (onSessionChange: (Boolean) -> Unit) -> Unit = {},
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    var savedDateIso by rememberSaveable { mutableStateOf(state.selectedDate.toString()) }
    var savedTimeframe by rememberSaveable { mutableStateOf(state.timeframe.name) }
    var savedViewMode by rememberSaveable { mutableStateOf(state.viewMode.name) }
    var savedSubjectId by rememberSaveable { mutableStateOf(state.selectedSubjectId) }
    var savedSection by rememberSaveable { mutableStateOf(state.section.name) }
    var savedUpcomingStart by rememberSaveable { mutableStateOf<String?>(state.upcomingStart.toString()) }
    var savedLogbookEnd by rememberSaveable { mutableStateOf<String?>(state.logbookEnd.toString()) }
    var restoredOnce by remember { mutableStateOf(false) }

    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                viewModel.onIntent(PlanIntent.RefreshToday)
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    LaunchedEffect(Unit) {
        viewModel.onIntent(PlanIntent.RefreshToday)
        while (true) {
            delay(60_000L)
            viewModel.onIntent(PlanIntent.RefreshToday)
        }
    }

    LaunchedEffect(Unit) {
        if (!restoredOnce) {
            restoredOnce = true
            val restored = PlanViewStateSnapshot(
                selectedDateIso = savedDateIso,
                timeframeName = savedTimeframe,
                viewModeName = savedViewMode,
                selectedSubjectId = savedSubjectId,
                sectionName = savedSection,
                upcomingStartIso = savedUpcomingStart,
                logbookEndIso = savedLogbookEnd,
            ).restore(fallbackDate = state.today, reviewBoxEnabled = reviewBoxEnabled)
            if (restored.selectedDate != state.selectedDate) {
                viewModel.onIntent(PlanIntent.SelectDate(restored.selectedDate))
            }
            if (restored.timeframe != state.timeframe) {
                viewModel.onIntent(PlanIntent.SetTimeframe(restored.timeframe))
            }
            if (restored.viewMode != state.viewMode) {
                viewModel.onIntent(PlanIntent.SetViewMode(restored.viewMode))
            }
            if (restored.selectedSubjectId != state.selectedSubjectId) {
                viewModel.onIntent(PlanIntent.SelectSubjectFilter(restored.selectedSubjectId))
            }
            if (restored.section != state.section) {
                viewModel.onIntent(PlanIntent.SetSection(restored.section))
            }
            viewModel.onIntent(PlanIntent.SetUpcomingStart(restored.upcomingStart))
            viewModel.onIntent(PlanIntent.SetLogbookEnd(restored.logbookEnd))
        }
    }

    LaunchedEffect(
        state.selectedDate,
        state.timeframe,
        state.viewMode,
        state.selectedSubjectId,
        state.section,
        state.upcomingStart,
        state.logbookEnd,
    ) {
        if (restoredOnce) {
            savedDateIso = state.selectedDate.toString()
            savedTimeframe = state.timeframe.name
            savedViewMode = state.viewMode.name
            savedSubjectId = state.selectedSubjectId
            savedSection = state.section.name
            savedUpcomingStart = state.upcomingStart.toString()
            savedLogbookEnd = state.logbookEnd.toString()
        }
    }

    LaunchedEffect(reviewBoxEnabled, state.viewMode) {
        if (!reviewBoxEnabled && state.viewMode == PlanViewMode.REVIEW) {
            viewModel.onIntent(PlanIntent.SetViewMode(PlanViewMode.LIST))
        }
    }

    LaunchedEffect(Unit) {
        viewModel.effects.collect { effect ->
            when (effect) {
                is PlanEffect.ShowMessage -> onShowMessage(effect.text)
                is PlanEffect.ShowError -> onShowMessage(effect.error.userMessageFa)
                is PlanEffect.ShowUndo -> onShowUndo(effect.text) {
                    viewModel.onIntent(PlanIntent.UndoMove(effect.itemId, effect.previousDate))
                }
                is PlanEffect.ShowBatchUndo -> onShowUndo(effect.text) {
                    viewModel.onIntent(PlanIntent.UndoBatchMove(effect.moves))
                }
                is PlanEffect.ShowBatchMoveUndo -> onShowUndo(effect.text) {
                    viewModel.onIntent(PlanIntent.UndoBatchMoves(effect.undo))
                }
                is PlanEffect.ShowToggleUndo -> onShowUndo(effect.text) {
                    viewModel.onIntent(PlanIntent.UndoToggleItem(effect.undo))
                }
                is PlanEffect.ShowStatusUndo -> onShowUndo(effect.text) {
                    viewModel.onIntent(PlanIntent.UndoStatusChange(effect.itemId, effect.previousStatus))
                }
                is PlanEffect.ShowCapUndo -> onShowUndo(effect.text) {
                    viewModel.onIntent(PlanIntent.UndoDayCap(effect.localDate, effect.previousCapMinutes))
                }
                is PlanEffect.ShowBacklogUndo -> onShowUndo(effect.text) {
                    viewModel.onIntent(PlanIntent.UndoBacklogDecisions(effect.moves, effect.completed))
                }
            }
        }
    }

    PlanScreen(
        state = state,
        onIntent = viewModel::onIntent,
        onOpenSettings = onOpenSettings,
        onShowMessage = onShowMessage,
        reviewBoxEnabled = reviewBoxEnabled,
        onStartFocus = onStartFocus,
        onStartPomodoro = onStartPomodoro,
        reviewContent = reviewContent,
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PlanScreen(
    state: PlanUiState,
    onIntent: (PlanIntent) -> Unit,
    onOpenSettings: () -> Unit,
    onShowMessage: (String) -> Unit = {},
    reviewBoxEnabled: Boolean = false,
    onStartFocus: ((ResolvedStudyOccurrence) -> Unit)? = null,
    onStartPomodoro: ((ResolvedStudyOccurrence) -> Unit)? = null,
    reviewContent: @Composable (onSessionChange: (Boolean) -> Unit) -> Unit = {},
) {
    val view = LocalView.current
    val cs = MaterialTheme.colorScheme
    val todayIso = state.today.toString()
    val tomorrowIso = state.today.plusDays(1).toString()

    var showViewsSheet by remember { mutableStateOf(false) }
    var showDatePicker by remember { mutableStateOf(false) }
    var showBurnupSheet by remember { mutableStateOf(false) }
    var showGoalsSheet by remember { mutableStateOf(false) }
    var showGoalEditor by remember { mutableStateOf(false) }
    var editingGoal by remember { mutableStateOf<GoalEvent?>(null) }
    var showSubjectManager by remember { mutableStateOf(false) }
    var showAiSheet by remember { mutableStateOf(false) }
    var showTriageSheet by remember { mutableStateOf(false) }
    var editingCapDate by remember { mutableStateOf<Pair<LocalDate, Int>?>(null) }

    var showTaskEditor by remember { mutableStateOf(false) }
    var editingItem by remember { mutableStateOf<StudyItem?>(null) }
    var editingOccurrenceDate by remember { mutableStateOf<LocalDate?>(null) }
    var newTaskDefaultDate by remember { mutableStateOf<String?>(state.selectedDate.toString()) }

    var detailOccurrence by remember { mutableStateOf<ResolvedStudyOccurrence?>(null) }
    var reschedulingOccurrence by remember { mutableStateOf<ResolvedStudyOccurrence?>(null) }

    var selectedRows by remember { mutableStateOf(emptyMap<String, ResolvedStudyOccurrence>()) }
    var showBatchDatePicker by remember { mutableStateOf(false) }
    var batchTargetDate by remember { mutableStateOf<LocalDate?>(null) }

    var reviewSessionActive by remember { mutableStateOf(false) }

    val effectiveViewMode = if (state.viewMode == PlanViewMode.REVIEW && !reviewBoxEnabled) {
        PlanViewMode.LIST
    } else {
        state.viewMode
    }
    val selectedItemIds = selectedRows.keys
    val contextKey = remember(
        effectiveViewMode,
        state.timeframe,
        state.section,
        state.selectedSubjectId,
        state.selectedDate,
    ) {
        "${effectiveViewMode.name}|${state.timeframe.name}|${state.section.name}|${state.selectedSubjectId.orEmpty()}|${state.selectedDate}"
    }

    LaunchedEffect(contextKey) {
        selectedRows = emptyMap()
        batchTargetDate = null
    }
    LaunchedEffect(effectiveViewMode) {
        if (effectiveViewMode != PlanViewMode.REVIEW) reviewSessionActive = false
    }
    BackHandler(enabled = selectedRows.isNotEmpty()) {
        selectedRows = emptyMap()
    }

    val toggleSelection: (ResolvedStudyOccurrence) -> Unit = { occ ->
        BejonbHaptics.tap(view)
        val id = occ.item.id
        selectedRows = if (id in selectedRows) selectedRows - id else selectedRows + (id to occ)
    }

    val handlePlay: (ResolvedStudyOccurrence) -> Unit = { occ ->
        if (occ.occurrenceDate.isBlank()) {
            onShowMessage("اول برای این وظیفه یه روز انتخاب کن.")
            reschedulingOccurrence = occ
        } else {
            onStartFocus?.invoke(occ)
        }
    }

    val handlePomodoro: (ResolvedStudyOccurrence) -> Unit = { occ ->
        if (occ.occurrenceDate.isBlank()) {
            onShowMessage("اول برای این وظیفه یه روز انتخاب کن.")
            reschedulingOccurrence = occ
        } else {
            onStartPomodoro?.invoke(occ)
        }
    }

    val openNewTaskEditor: (String?) -> Unit = { defaultDateIso ->
        editingItem = null
        editingOccurrenceDate = null
        newTaskDefaultDate = defaultDateIso
        showTaskEditor = true
    }

    val openEditTaskEditor: (ResolvedStudyOccurrence) -> Unit = { occ ->
        editingItem = occ.item
        editingOccurrenceDate = occ.occurrenceDate.takeIf { it.isNotBlank() }
            ?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
        newTaskDefaultDate = occ.occurrenceDate.takeIf { it.isNotBlank() }
        showTaskEditor = true
    }

    val toggleDoneCanonical: (ResolvedStudyOccurrence) -> Unit = { occ ->
        val key = canonicalCompletionKeyFor(occ.item, occ.occurrenceDate.ifBlank { null })
        onIntent(PlanIntent.ToggleItem(occ.item.id, key, !occ.done))
    }

    val overdueCount = remember(state.triageCandidates) {
        state.triageCandidates.count { it.reason == TriageReason.OVERDUE }
    }
    val overflowMinutes = remember(state.triageCandidates) {
        state.triageCandidates
            .filter { it.reason == TriageReason.CAPACITY }
            .sumOf { it.occurrence.item.estimatedMinutes.coerceAtLeast(0) }
    }
    val showTriageLine = state.triageCandidates.isNotEmpty() && (
        (state.isBaseMode && state.section == PlanSection.DAY && state.selectedDate == state.today) ||
            (effectiveViewMode == PlanViewMode.LIST && state.section != PlanSection.LOGBOOK && state.timeframe == PlanTimeframe.WEEK)
        )

    val headerBlock: @Composable () -> Unit = {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 52.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "برنامه‌ریز",
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier
                    .weight(1f)
                    .semantics { heading() },
            )
            if (!(effectiveViewMode == PlanViewMode.REVIEW && reviewSessionActive) && selectedRows.isEmpty()) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(2.dp),
                ) {
                    IconButton(
                        onClick = { showAiSheet = true },
                        modifier = Modifier.size(48.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.AutoAwesome,
                            contentDescription = "دستیار هوش مصنوعی",
                        )
                    }
                    Surface(
                        onClick = {
                            BejonbHaptics.tap(view)
                            showViewsSheet = true
                        },
                        shape = CircleShape,
                        color = cs.surfaceContainerHigh,
                        modifier = Modifier.heightIn(min = 48.dp),
                    ) {
                        Box(
                            modifier = Modifier.padding(horizontal = 14.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = "نمای برنامه",
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.SemiBold,
                                color = cs.onSurface,
                                maxLines = 1,
                            )
                        }
                    }
                }
            }
        }
    }

    val activeFilterChip: @Composable () -> Unit = {
        val groupName = state.activeSubjectName
        if (!groupName.isNullOrBlank()) {
            Surface(
                onClick = {
                    BejonbHaptics.tap(view)
                    onIntent(PlanIntent.SelectSubjectFilter(null))
                },
                shape = CircleShape,
                color = cs.secondaryContainer,
                modifier = Modifier.heightIn(min = 40.dp),
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Text(
                        text = "گروه ${groupName.bidiIsolate()}",
                        style = MaterialTheme.typography.labelMedium,
                        color = cs.onSecondaryContainer,
                        maxLines = 1,
                    )
                    Icon(
                        imageVector = Icons.Rounded.Close,
                        contentDescription = "برداشتن فیلتر گروه",
                        modifier = Modifier.size(14.dp),
                        tint = cs.onSecondaryContainer,
                    )
                }
            }
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        if (effectiveViewMode == PlanViewMode.REVIEW && reviewBoxEnabled) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .statusBarsPadding(),
            ) {
                Column(
                    modifier = Modifier.padding(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 6.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    headerBlock()
                    if (!reviewSessionActive) {
                        PlanToolbar(
                            state = state,
                            onSelectSection = { onIntent(PlanIntent.SetSection(it)) },
                            onReturnToBase = { onIntent(PlanIntent.ReturnToBaseList) },
                            onStepRange = { onIntent(PlanIntent.StepRange(it)) },
                            onStepLogbook = { onIntent(PlanIntent.StepLogbook(it)) },
                        )
                    }
                }
                Box(modifier = Modifier.weight(1f)) {
                    reviewContent { active -> reviewSessionActive = active }
                }
            }
        } else {
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .statusBarsPadding(),
                contentPadding = PaddingValues(
                    start = 16.dp,
                    end = 16.dp,
                    top = 12.dp,
                    bottom = LocalBejonbBottomContentInset.current,
                ),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                item(key = "header") {
                    headerBlock()
                }

                item(key = "toolbar") {
                    PlanToolbar(
                        state = state,
                        onSelectSection = { onIntent(PlanIntent.SetSection(it)) },
                        onReturnToBase = { onIntent(PlanIntent.ReturnToBaseList) },
                        onStepRange = { onIntent(PlanIntent.StepRange(it)) },
                        onStepLogbook = { onIntent(PlanIntent.StepLogbook(it)) },
                    )
                }

                if (state.activeSubjectName != null) {
                    item(key = "group-filter-chip") {
                        activeFilterChip()
                    }
                }

                if (showTriageLine) {
                    item(key = "triage-line") {
                        Surface(
                            onClick = {
                                BejonbHaptics.tap(view)
                                showTriageSheet = true
                            },
                            shape = BejonbShapes.Control,
                            color = cs.surfaceContainerLow,
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .heightIn(min = 48.dp)
                                    .padding(horizontal = 14.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                val parts = buildList {
                                    if (overdueCount > 0) add("${overdueCount.toPersianDigits()} وظیفه از قبل مونده")
                                    if (overflowMinutes > 0) add("${overflowMinutes.toPersianDigits()} دقیقه بیش از ظرفیت")
                                }
                                Text(
                                    text = parts.joinToString(" · "),
                                    style = MaterialTheme.typography.bodyMedium.tabular,
                                    color = cs.onSurface,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.weight(1f),
                                )
                                Spacer(Modifier.width(8.dp))
                                Text(
                                    text = "بررسی",
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = FontWeight.Bold,
                                    color = cs.primary,
                                )
                            }
                        }
                    }
                }

                when {
                    effectiveViewMode == PlanViewMode.KANBAN -> {
                        item(key = "board-view") {
                            PlanBoardView(
                                rows = state.timeframeItems,
                                inbox = state.inboxItems,
                                today = state.today,
                                selectedItemIds = selectedItemIds,
                                onScheduleInbox = { item, target -> onIntent(PlanIntent.MoveItem(item.id, target.toString())) },
                                onPickDateForInbox = { item ->
                                    reschedulingOccurrence = ResolvedStudyOccurrence(
                                        item = item,
                                        subject = state.subjects.firstOrNull { it.id == item.subjectId },
                                        occurrenceDate = "",
                                        occurrenceKey = ItemCompletion.ONCE,
                                        done = false,
                                        actualMinutes = 0,
                                    )
                                },
                                onSetStatus = { item, status -> onIntent(PlanIntent.SetKanbanStatus(item.id, status)) },
                                onToggleSelect = { id ->
                                    val match = (state.timeframeItems + state.inboxItems).firstOrNull { it.item.id == id }
                                    if (match != null) toggleSelection(match)
                                },
                                onToggleDone = toggleDoneCanonical,
                                onOpenDetails = { detailOccurrence = it },
                                onPlay = handlePlay,
                            )
                        }
                    }

                    effectiveViewMode == PlanViewMode.CALENDAR -> {
                        item(key = "calendar-view") {
                            PlanCalendarView(
                                monthGroups = state.monthGroups,
                                selectedDate = state.selectedDate,
                                today = state.today,
                                selectedDateEvents = state.selectedDateEvents,
                                calendarEventDates = state.calendarEventDates,
                                selectedItemIds = selectedItemIds,
                                onSelectDate = { onIntent(PlanIntent.SelectDate(it)) },
                                onAdd = { d -> openNewTaskEditor(d.toString()) },
                                onEditCap = { g -> editingCapDate = g.date to g.capMinutes },
                                onToggleSelect = { id ->
                                    val match = state.monthGroups.asSequence().flatMap { it.rows.asSequence() }
                                        .firstOrNull { it.item.id == id }
                                    if (match != null) toggleSelection(match)
                                },
                                onToggleDone = toggleDoneCanonical,
                                onOpenDetails = { detailOccurrence = it },
                                onPlay = handlePlay,
                            )
                        }
                    }

                    state.isBaseMode && state.section == PlanSection.UPCOMING -> {
                        val nonEmpty = state.upcomingGroups.filter { it.rows.isNotEmpty() }
                        if (nonEmpty.isEmpty()) {
                            item(key = "upcoming-empty") {
                                EmptyPlanState(
                                    title = "هفت روز پیش رو خالیه.",
                                    body = "می‌تونی برای روزهای آینده وظیفه بچینی یا از صندوق منتقل کنی.",
                                    onAddTask = { openNewTaskEditor(state.upcomingStart.toString()) },
                                    onAskAi = { showAiSheet = true },
                                )
                            }
                        } else {
                            nonEmpty.forEach { group ->
                                item(key = "up-hdr-${group.date}") {
                                    PlanDayHeader(
                                        group = group,
                                        today = state.today,
                                        onAdd = { openNewTaskEditor(group.date.toString()) },
                                        onEditCap = { editingCapDate = group.date to group.capMinutes },
                                    )
                                }
                                itemsIndexed(
                                    items = group.rows,
                                    key = { _, occ -> "up-${group.date}-${occ.item.id}:${occ.occurrenceKey}" },
                                ) { idx, occ ->
                                    PlanTaskRow(
                                        occurrence = occ,
                                        index = idx,
                                        totalCount = group.rows.size,
                                        selected = occ.item.id in selectedItemIds,
                                        selectionMode = selectedItemIds.isNotEmpty(),
                                        onToggleSelect = { toggleSelection(occ) },
                                        onToggleDone = { toggleDoneCanonical(occ) },
                                        onOpenDetails = { detailOccurrence = occ },
                                        onPlay = { handlePlay(occ) },
                                    )
                                }
                            }
                        }
                        item(key = "upcoming-pager") {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(top = 4.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                if (state.upcomingStart.isAfter(state.today.plusDays(1))) {
                                    OutlinedButton(
                                        onClick = { onIntent(PlanIntent.StepUpcoming(-1)) },
                                        modifier = Modifier.heightIn(min = 48.dp),
                                    ) {
                                        Text("۷ روز قبل")
                                    }
                                }
                                OutlinedButton(
                                    onClick = { onIntent(PlanIntent.StepUpcoming(1)) },
                                    modifier = Modifier.heightIn(min = 48.dp),
                                ) {
                                    Text("۷ روز بعد")
                                }
                            }
                        }
                    }

                    state.isBaseMode && state.section == PlanSection.INBOX -> {
                        if (state.inboxItems.isEmpty()) {
                            item(key = "inbox-empty") {
                                EmptyPlanState(
                                    title = "صندوقت خالیه. وظایف بدون تاریخ اینجا میان.",
                                    body = "با دکمهٔ + یک وظیفه بدون تاریخ ثبت کن تا سر فرصت براش روز انتخاب کنی.",
                                    onAddTask = { openNewTaskEditor(null) },
                                    onAskAi = { showAiSheet = true },
                                )
                            }
                        } else {
                            itemsIndexed(
                                items = state.inboxItems,
                                key = { _, occ -> "inbox-${occ.item.id}" },
                            ) { idx, occ ->
                                Surface(
                                    shape = BejonbShapes.Control,
                                    color = cs.surfaceContainerLow,
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Column(
                                        modifier = Modifier.padding(6.dp),
                                        verticalArrangement = Arrangement.spacedBy(6.dp),
                                    ) {
                                        PlanTaskRow(
                                            occurrence = occ,
                                            index = 0,
                                            totalCount = 1,
                                            selected = occ.item.id in selectedItemIds,
                                            selectionMode = selectedItemIds.isNotEmpty(),
                                            onToggleSelect = { toggleSelection(occ) },
                                            onToggleDone = { toggleDoneCanonical(occ) },
                                            onOpenDetails = { detailOccurrence = occ },
                                            onPlay = { handlePlay(occ) },
                                            allowSwipe = false,
                                        )
                                        Row(
                                            modifier = Modifier.padding(horizontal = 4.dp),
                                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                                        ) {
                                            FilterChip(
                                                selected = false,
                                                onClick = { onIntent(PlanIntent.MoveItem(occ.item.id, todayIso)) },
                                                label = { Text("امروز", maxLines = 1) },
                                                modifier = Modifier.heightIn(min = 48.dp),
                                            )
                                            FilterChip(
                                                selected = false,
                                                onClick = { onIntent(PlanIntent.MoveItem(occ.item.id, tomorrowIso)) },
                                                label = { Text("فردا", maxLines = 1) },
                                                modifier = Modifier.heightIn(min = 48.dp),
                                            )
                                            FilterChip(
                                                selected = false,
                                                onClick = { reschedulingOccurrence = occ },
                                                leadingIcon = {
                                                    Icon(
                                                        Icons.Rounded.CalendarMonth,
                                                        contentDescription = null,
                                                        modifier = Modifier.size(15.dp),
                                                    )
                                                },
                                                label = { Text("تاریخ دیگر", maxLines = 1) },
                                                modifier = Modifier.heightIn(min = 48.dp),
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    effectiveViewMode == PlanViewMode.LIST && state.section == PlanSection.LOGBOOK -> {
                        if (state.logbookGroups.isEmpty()) {
                            item(key = "logbook-empty") {
                                Text(
                                    text = "توی این بازه هنوز وظیفه‌ای انجام نشده.",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = cs.onSurfaceVariant,
                                    modifier = Modifier.padding(vertical = 24.dp),
                                )
                            }
                        } else {
                            state.logbookGroups.forEach { group ->
                                val keyPrefix = group.date?.toString() ?: "undated"
                                item(key = "log-hdr-$keyPrefix") {
                                    Text(
                                        text = group.date?.let { JalaliCalendar.fromLocalDate(it).formatLongPersian() }
                                            ?: "بدون تاریخ",
                                        style = MaterialTheme.typography.titleSmall,
                                        fontWeight = FontWeight.SemiBold,
                                        color = cs.onSurfaceVariant,
                                        modifier = Modifier.padding(top = 8.dp),
                                    )
                                }
                                itemsIndexed(
                                    items = group.rows,
                                    key = { _, occ -> "log-$keyPrefix-${occ.item.id}:${occ.occurrenceKey}" },
                                ) { idx, occ ->
                                    PlanTaskRow(
                                        occurrence = occ,
                                        index = idx,
                                        totalCount = group.rows.size,
                                        selected = false,
                                        selectionMode = false,
                                        onToggleSelect = {},
                                        onToggleDone = { toggleDoneCanonical(occ) },
                                        onOpenDetails = { detailOccurrence = occ },
                                        allowSwipe = false,
                                    )
                                }
                            }
                        }
                        item(key = "logbook-pager") {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(top = 4.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                OutlinedButton(
                                    onClick = { onIntent(PlanIntent.StepLogbook(-1)) },
                                    modifier = Modifier.heightIn(min = 48.dp),
                                ) {
                                    Text("۳۰ روز قبل")
                                }
                                if (state.logbookEnd.isBefore(state.today)) {
                                    OutlinedButton(
                                        onClick = { onIntent(PlanIntent.StepLogbook(1)) },
                                        modifier = Modifier.heightIn(min = 48.dp),
                                    ) {
                                        Text("۳۰ روز بعد")
                                    }
                                }
                            }
                        }
                    }

                    else -> {
                        // Base DAY list view or secondary WEEK / MONTH / ALL list frame
                        val anyRowsInGroups = state.dayGroups.any { it.rows.isNotEmpty() }
                        val showEmptyBanner = !anyRowsInGroups &&
                            (state.timeframe != PlanTimeframe.ALL_AND_INBOX || state.inboxItems.isEmpty())

                        if (state.timeframe == PlanTimeframe.TODAY) {
                            state.dayGroups.firstOrNull()?.let { dayGroup ->
                                item(key = "day-hdr-${dayGroup.date}") {
                                    PlanDayHeader(
                                        group = dayGroup,
                                        today = state.today,
                                        onAdd = { openNewTaskEditor(dayGroup.date.toString()) },
                                        onEditCap = { editingCapDate = dayGroup.date to dayGroup.capMinutes },
                                        onReturnToday = { onIntent(PlanIntent.SelectDate(state.today)) },
                                    )
                                }
                                if (dayGroup.rows.isNotEmpty()) {
                                    itemsIndexed(
                                        items = dayGroup.rows,
                                        key = { _, occ -> "day-${dayGroup.date}-${occ.item.id}:${occ.occurrenceKey}" },
                                    ) { idx, occ ->
                                        PlanTaskRow(
                                            occurrence = occ,
                                            index = idx,
                                            totalCount = dayGroup.rows.size,
                                            selected = occ.item.id in selectedItemIds,
                                            selectionMode = selectedItemIds.isNotEmpty(),
                                            onToggleSelect = { toggleSelection(occ) },
                                            onToggleDone = { toggleDoneCanonical(occ) },
                                            onOpenDetails = { detailOccurrence = occ },
                                            onPlay = { handlePlay(occ) },
                                        )
                                    }
                                }
                            }
                        } else {
                            state.dayGroups.forEach { dayGroup ->
                                if (dayGroup.rows.isNotEmpty() || dayGroup.date == state.selectedDate) {
                                    item(key = "day-hdr-${dayGroup.date}") {
                                        PlanDayHeader(
                                            group = dayGroup,
                                            today = state.today,
                                            onAdd = { openNewTaskEditor(dayGroup.date.toString()) },
                                            onEditCap = { editingCapDate = dayGroup.date to dayGroup.capMinutes },
                                        )
                                    }
                                    itemsIndexed(
                                        items = dayGroup.rows,
                                        key = { _, occ -> "day-${dayGroup.date}-${occ.item.id}:${occ.occurrenceKey}" },
                                    ) { idx, occ ->
                                        PlanTaskRow(
                                            occurrence = occ,
                                            index = idx,
                                            totalCount = dayGroup.rows.size,
                                            selected = occ.item.id in selectedItemIds,
                                            selectionMode = selectedItemIds.isNotEmpty(),
                                            onToggleSelect = { toggleSelection(occ) },
                                            onToggleDone = { toggleDoneCanonical(occ) },
                                            onOpenDetails = { detailOccurrence = occ },
                                            onPlay = { handlePlay(occ) },
                                        )
                                    }
                                } else {
                                    item(key = "empty-day-${dayGroup.date}") {
                                        val shortFa = JalaliCalendar.formatShort(dayGroup.date)
                                        val longFa = JalaliCalendar.fromLocalDate(dayGroup.date).formatLongPersian()
                                        Surface(
                                            shape = BejonbShapes.Chip,
                                            color = cs.surfaceContainerLow.copy(alpha = 0.65f),
                                            modifier = Modifier.fillMaxWidth(),
                                        ) {
                                            Row(
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .heightIn(min = 48.dp)
                                                    .padding(horizontal = 12.dp),
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                            ) {
                                                Text(
                                                    text = shortFa,
                                                    style = MaterialTheme.typography.labelLarge,
                                                    color = cs.onSurfaceVariant,
                                                )
                                                TextButton(
                                                    onClick = { openNewTaskEditor(dayGroup.date.toString()) },
                                                    modifier = Modifier
                                                        .heightIn(min = 48.dp)
                                                        .semantics {
                                                            contentDescription = "افزودن وظیفه به $longFa"
                                                        },
                                                ) {
                                                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                                                    Spacer(Modifier.width(4.dp))
                                                    Text("افزودن")
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        if (showEmptyBanner) {
                            item(key = "empty-list") {
                                val emptyTitle = when {
                                    state.allItemsCount == 0 -> "برای امروز چیزی نچیدی."
                                    state.selectedSubjectId != null && state.hasFrameItems -> "با این گروه چیزی پیدا نشد."
                                    else -> "برای این روز برنامه‌ای نداری."
                                }
                                val emptyBody = if (state.selectedSubjectId != null && state.hasFrameItems) {
                                    "فیلتر گروه رو بردار تا همهٔ وظایف این بازه رو ببینی."
                                } else {
                                    "یه وظیفه تازه ثبت کن یا از دستیار هوشمند کمک بگیر."
                                }
                                EmptyPlanState(
                                    title = emptyTitle,
                                    body = emptyBody,
                                    onAddTask = { openNewTaskEditor(state.selectedDate.toString()) },
                                    onAskAi = { showAiSheet = true },
                                    onClearFilter = if (state.selectedSubjectId != null && state.hasFrameItems) {
                                        { onIntent(PlanIntent.SelectSubjectFilter(null)) }
                                    } else {
                                        null
                                    },
                                )
                            }
                        }

                        if (state.timeframe == PlanTimeframe.ALL_AND_INBOX && state.inboxItems.isNotEmpty()) {
                            item(key = "all-inbox-hdr") {
                                Text(
                                    text = "صندوق ورودی",
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.SemiBold,
                                    color = cs.onSurfaceVariant,
                                    modifier = Modifier.padding(top = 8.dp),
                                )
                            }
                            itemsIndexed(
                                items = state.inboxItems,
                                key = { _, occ -> "all-inbox-${occ.item.id}" },
                            ) { idx, occ ->
                                PlanTaskRow(
                                    occurrence = occ,
                                    index = idx,
                                    totalCount = state.inboxItems.size,
                                    selected = occ.item.id in selectedItemIds,
                                    selectionMode = selectedItemIds.isNotEmpty(),
                                    onToggleSelect = { toggleSelection(occ) },
                                    onToggleDone = { toggleDoneCanonical(occ) },
                                    onOpenDetails = { detailOccurrence = occ },
                                    onPlay = { handlePlay(occ) },
                                    allowSwipe = false,
                                )
                            }
                        } else if (state.isBaseMode && state.section == PlanSection.DAY && state.inboxItems.isNotEmpty()) {
                            item(key = "inbox-cta-footer") {
                                Surface(
                                    onClick = { onIntent(PlanIntent.SetSection(PlanSection.INBOX)) },
                                    shape = BejonbShapes.Control,
                                    color = cs.secondaryContainer.copy(alpha = 0.55f),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(top = 4.dp),
                                ) {
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .heightIn(min = 52.dp)
                                            .padding(horizontal = 14.dp, vertical = 10.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                                            modifier = Modifier.weight(1f),
                                        ) {
                                            Icon(
                                                Icons.Rounded.Inbox,
                                                contentDescription = null,
                                                tint = cs.onSecondaryContainer,
                                                modifier = Modifier.size(18.dp),
                                            )
                                            Text(
                                                text = "${state.inboxItems.size.toPersianDigits()} وظیفه بدون تاریخ توی صندوقه",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = cs.onSecondaryContainer,
                                            )
                                        }
                                        Text(
                                            text = "مشاهده",
                                            style = MaterialTheme.typography.labelLarge,
                                            color = cs.primary,
                                            fontWeight = FontWeight.Bold,
                                        )
                                    }
                                }
                            }
                        }

                        if (state.isBaseMode && state.section == PlanSection.DAY && reviewBoxEnabled) {
                            item(key = "review-entry") {
                                Surface(
                                    onClick = { onIntent(PlanIntent.SetViewMode(PlanViewMode.REVIEW)) },
                                    shape = BejonbShapes.Control,
                                    color = cs.surfaceContainerLow,
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .heightIn(min = 52.dp)
                                            .padding(horizontal = 14.dp, vertical = 10.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                    ) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        ) {
                                            Icon(
                                                Icons.Rounded.Style,
                                                contentDescription = null,
                                                tint = cs.primary,
                                                modifier = Modifier.size(18.dp),
                                            )
                                            Text(
                                                text = "جعبهٔ مرور",
                                                style = MaterialTheme.typography.labelLarge,
                                                color = cs.onSurface,
                                            )
                                        }
                                        Icon(
                                            Icons.Rounded.ChevronLeft,
                                            contentDescription = null,
                                            tint = cs.onSurfaceVariant,
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        AnimatedVisibility(
            visible = selectedRows.isNotEmpty(),
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 96.dp),
        ) {
            Surface(
                shape = BejonbShapes.Card,
                color = cs.primaryContainer,
                tonalElevation = 4.dp,
                shadowElevation = 6.dp,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    IconButton(
                        onClick = { selectedRows = emptyMap() },
                        modifier = Modifier.size(48.dp),
                    ) {
                        Icon(Icons.Rounded.Close, contentDescription = "لغو انتخاب", tint = cs.onPrimaryContainer)
                    }
                    Text(
                        text = "${selectedRows.size.toPersianDigits()} وظیفه",
                        style = MaterialTheme.typography.labelLarge.tabular,
                        fontWeight = FontWeight.Bold,
                        color = cs.onPrimaryContainer,
                        maxLines = 1,
                        modifier = Modifier.weight(1f),
                    )
                    FilledTonalButton(
                        onClick = { showBatchDatePicker = true },
                        modifier = Modifier.heightIn(min = 48.dp),
                    ) {
                        Icon(Icons.Rounded.CalendarMonth, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("انتقال گروهی", maxLines = 1)
                    }
                }
            }
        }
    }

    if (showViewsSheet) {
        PlanViewsSheet(
            viewMode = effectiveViewMode,
            timeframe = state.timeframe,
            subjects = state.subjects,
            selectedSubjectId = state.selectedSubjectId,
            goalsCount = state.goals.size,
            reviewBoxEnabled = reviewBoxEnabled,
            onSelectMode = { mode ->
                if (mode == PlanViewMode.LIST && state.section == PlanSection.LOGBOOK) {
                    onIntent(PlanIntent.SetSection(PlanSection.DAY))
                } else {
                    onIntent(PlanIntent.SetViewMode(mode))
                }
            },
            onSelectTimeframe = { frame ->
                onIntent(PlanIntent.SetTimeframe(frame))
                if (state.section == PlanSection.LOGBOOK || (effectiveViewMode == PlanViewMode.LIST && state.section != PlanSection.DAY)) {
                    onIntent(PlanIntent.SetSection(PlanSection.DAY))
                    if (frame != PlanTimeframe.TODAY) onIntent(PlanIntent.SetTimeframe(frame))
                }
            },
            onSelectSubject = { id -> onIntent(PlanIntent.SelectSubjectFilter(id)) },
            onAddSubject = { showSubjectManager = true },
            onOpenLogbook = { onIntent(PlanIntent.SetSection(PlanSection.LOGBOOK)) },
            onPickDate = { showDatePicker = true },
            onOpenBurnup = { showBurnupSheet = true },
            onOpenGoals = { showGoalsSheet = true },
            onDismiss = { showViewsSheet = false },
        )
    }

    if (showDatePicker) {
        BejonbDatePickerDialog(
            initialDate = state.selectedDate,
            today = state.today,
            allowClear = false,
            title = "رفتن به تاریخ",
            onDismiss = { showDatePicker = false },
            onSelectDate = { picked ->
                if (picked != null) onIntent(PlanIntent.SelectDate(picked))
                showDatePicker = false
            },
        )
    }

    if (showBurnupSheet) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(
            onDismissRequest = { showBurnupSheet = false },
            sheetState = sheetState,
            containerColor = cs.surfaceContainerLow,
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(horizontal = 16.dp, vertical = 10.dp),
            ) {
                BurnupChart(points = state.burnup)
            }
        }
    }

    if (showGoalsSheet) {
        PlanGoalsSheet(
            goals = state.goals,
            onAddGoal = {
                editingGoal = null
                showGoalEditor = true
            },
            onEditGoal = { g ->
                editingGoal = g
                showGoalEditor = true
            },
            onDismiss = { showGoalsSheet = false },
        )
    }

    editingCapDate?.let { (date, cap) ->
        PlanDayCapSheet(
            date = date,
            initialCapMinutes = cap,
            onSave = { nextCap -> onIntent(PlanIntent.UpdateDayCap(date.toString(), nextCap)) },
            onDismiss = { editingCapDate = null },
        )
    }

    if (showTriageSheet && state.triageCandidates.isNotEmpty()) {
        PlanOverdueTriageSheet(
            candidates = state.triageCandidates,
            onApply = { requests ->
                onIntent(PlanIntent.ApplyBatchMoves(requests, isRecovery = true))
            },
            onDismiss = { showTriageSheet = false },
        )
    }

    if (showBatchDatePicker) {
        BejonbDatePickerDialog(
            initialDate = state.selectedDate,
            today = state.today,
            allowClear = false,
            title = "انتقال گروهی ${selectedRows.size.toPersianDigits()} وظیفه",
            onDismiss = { showBatchDatePicker = false },
            onSelectDate = { picked ->
                showBatchDatePicker = false
                if (picked != null) batchTargetDate = picked
            },
        )
    }

    batchTargetDate?.let { target ->
        val rowsList = remember(selectedRows) { selectedRows.values.toList() }
        val allowedScopes = remember(rowsList, target, state.completionsMap) {
            RecurrenceEditScope.entries.filter { scope ->
                rowsList.all { row ->
                    if (!row.item.isRecurring) {
                        true
                    } else {
                        val from = row.occurrenceDate.takeIf { it.isNotBlank() }
                            ?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
                        scope in PlanSections.availableMoveScopes(row.item, from, target, state.completionsMap)
                    }
                }
            }
        }
        PlanBatchMoveConfirmSheet(
            selectedRows = rowsList,
            targetDate = target,
            allowedScopes = allowedScopes,
            onChangeDate = {
                batchTargetDate = null
                showBatchDatePicker = true
            },
            onApply = { scope ->
                val requests = rowsList.map { row ->
                    BatchMoveRequest(
                        itemId = row.item.id,
                        fromDate = row.occurrenceDate.ifBlank { null },
                        toDate = target.toString(),
                        scope = if (row.item.isRecurring) scope else RecurrenceEditScope.ALL,
                    )
                }
                onIntent(PlanIntent.ApplyBatchMoves(requests, isRecovery = false))
                batchTargetDate = null
                selectedRows = emptyMap()
            },
            onDismiss = { batchTargetDate = null },
        )
    }

    detailOccurrence?.let { occ ->
        val occDate = occ.occurrenceDate.takeIf { it.isNotBlank() }
            ?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
        PlanTaskDetailsSheet(
            occurrence = occ,
            today = state.today,
            onStartPomodoro = { handlePomodoro(occ) },
            onEdit = { openEditTaskEditor(occ) },
            onMoveNextDay = if (!occ.item.isRecurring && occDate != null) {
                { onIntent(PlanIntent.MoveItem(occ.item.id, occDate.plusDays(1).toString())) }
            } else {
                null
            },
            onReschedule = { reschedulingOccurrence = occ },
            onSelectForBatch = { toggleSelection(occ) },
            onDismiss = { detailOccurrence = null },
        )
    }

    reschedulingOccurrence?.let { occ ->
        val initDate = occ.occurrenceDate.takeIf { it.isNotBlank() }
            ?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
        BejonbDatePickerDialog(
            initialDate = initDate,
            today = state.today,
            allowClear = !occ.item.isRecurring,
            clearLabel = "انتقال به صندوق",
            title = "تغییر تاریخ وظیفه",
            onDismiss = { reschedulingOccurrence = null },
            onSelectDate = { picked ->
                reschedulingOccurrence = null
                if (!occ.item.isRecurring) {
                    onIntent(PlanIntent.MoveItem(occ.item.id, picked?.toString()))
                } else if (picked != null && occ.occurrenceDate.isNotBlank() && picked.toString() != occ.occurrenceDate) {
                    val req = BatchMoveRequest(
                        itemId = occ.item.id,
                        fromDate = occ.occurrenceDate,
                        toDate = picked.toString(),
                        scope = RecurrenceEditScope.THIS_ONLY,
                    )
                    onIntent(PlanIntent.ApplyBatchMoves(listOf(req)))
                }
            },
        )
    }

    if (showTaskEditor) {
        TaskEditorSheet(
            initialItem = editingItem,
            subjects = state.subjects,
            defaultDate = newTaskDefaultDate,
            reviewBoxEnabled = reviewBoxEnabled,
            onDismiss = {
                showTaskEditor = false
                editingItem = null
                editingOccurrenceDate = null
            },
            onSave = { item -> onIntent(PlanIntent.SaveItem(item)) },
            onSaveScoped = { item, scope ->
                val occDate = editingOccurrenceDate
                    ?: item.scheduledDate?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
                    ?: state.selectedDate
                onIntent(PlanIntent.SaveRecurringScoped(item, occDate, scope))
            },
            onDuplicate = { copy -> onIntent(PlanIntent.SaveItem(copy)) },
            onDelete = { id -> onIntent(PlanIntent.DeleteItem(id)) },
            onDeleteScoped = { item, scope ->
                val occDate = editingOccurrenceDate
                    ?: item.scheduledDate?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
                    ?: state.selectedDate
                onIntent(PlanIntent.DeleteRecurringScoped(item.id, occDate, scope))
            },
            onSkipOccurrence = { item ->
                val occDate = editingOccurrenceDate
                    ?: item.scheduledDate?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
                    ?: state.selectedDate
                onIntent(PlanIntent.SkipOccurrence(item, occDate))
            },
            onRequestNewSubject = { showSubjectManager = true },
        )
    }

    if (showSubjectManager) {
        SubjectManagerSheet(
            initialSubject = null,
            existingCount = state.subjects.size,
            onDismiss = { showSubjectManager = false },
            onSave = { subject -> onIntent(PlanIntent.SaveSubject(subject)) },
        )
    }

    if (showGoalEditor) {
        GoalEditorSheet(
            initialGoal = editingGoal,
            onDismiss = {
                showGoalEditor = false
                editingGoal = null
            },
            onSave = { goal -> onIntent(PlanIntent.SaveGoal(goal)) },
            onDelete = { id -> onIntent(PlanIntent.DeleteGoal(id)) },
        )
    }

    if (showAiSheet) {
        val aiVm: AiAssistantViewModel = koinViewModel()
        AiAssistantSheet(
            viewModel = aiVm,
            onOpenAiSettings = {
                showAiSheet = false
                onOpenSettings()
            },
            onShowMessage = onShowMessage,
            onDismiss = { showAiSheet = false },
        )
    }
}

@Composable
private fun EmptyPlanState(
    title: String,
    body: String,
    onAddTask: () -> Unit,
    onAskAi: () -> Unit,
    onClearFilter: (() -> Unit)? = null,
) {
    val cs = MaterialTheme.colorScheme
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 24.dp, vertical = 28.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Surface(shape = CircleShape, color = cs.primaryContainer, modifier = Modifier.size(64.dp)) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    Icons.Rounded.EventAvailable,
                    contentDescription = null,
                    tint = cs.onPrimaryContainer,
                    modifier = Modifier.size(30.dp),
                )
            }
        }
        Spacer(Modifier.height(4.dp))
        Text(title, style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
        Text(
            text = body,
            style = MaterialTheme.typography.bodyMedium,
            color = cs.onSurfaceVariant,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(8.dp))
        Row(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (onClearFilter != null) {
                FilledTonalButton(onClick = onClearFilter, modifier = Modifier.heightIn(min = 48.dp)) {
                    Text("برداشتن فیلتر")
                }
            } else {
                FilledTonalButton(onClick = onAddTask, modifier = Modifier.heightIn(min = 48.dp)) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("افزودن وظیفه")
                }
            }
            TextButton(onClick = onAskAi, modifier = Modifier.heightIn(min = 48.dp)) {
                Icon(Icons.Rounded.AutoAwesome, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text("دستیار هوشمند")
            }
        }
    }
}
