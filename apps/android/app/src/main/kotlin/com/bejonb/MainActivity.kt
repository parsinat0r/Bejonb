package com.bejonb

import androidx.compose.ui.res.stringResource
import com.bejonb.ui.designsystem.BejonbMessage
import androidx.compose.runtime.mutableStateListOf
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.SharedTransitionLayout
import androidx.compose.animation.SharedTransitionScope
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Analytics
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Style
import androidx.compose.material.icons.rounded.Today
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.FloatingActionButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.ui.platform.LocalAccessibilityManager
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.bejonb.data.preferences.BejonbPreferences
import com.bejonb.data.preferences.BejonbSettings
import androidx.compose.material.icons.rounded.ViewAgenda
import com.bejonb.feature.analytics.AnalyticsRoute
import com.bejonb.feature.analytics.AnalyticsViewModel
import com.bejonb.feature.calendar.CalendarRoute
import com.bejonb.feature.calendar.CalendarViewModel
import com.bejonb.feature.common.SectionTourSheet
import com.bejonb.feature.common.SubjectManagerSheet
import com.bejonb.feature.common.TaskEditorSheet
import com.bejonb.feature.common.TourSection
import com.bejonb.feature.common.TourStatus
import com.bejonb.feature.errors.ErrorsIntent
import com.bejonb.feature.errors.ErrorsRoute
import com.bejonb.feature.errors.ErrorsViewModel
import com.bejonb.feature.plan.PlanIntent
import com.bejonb.feature.plan.PlanRoute
import com.bejonb.feature.plan.PlanViewMode
import com.bejonb.feature.plan.PlanViewModel
import com.bejonb.feature.settings.SettingsIntent
import com.bejonb.feature.settings.SettingsScreen
import com.bejonb.feature.settings.SettingsViewModel
import com.bejonb.feature.today.CancelFocusConfirmDialog
import com.bejonb.feature.today.FocusTimerScreen
import com.bejonb.feature.today.TodayIntent
import com.bejonb.feature.today.TodayRoute
import com.bejonb.feature.today.TodayViewModel
import com.bejonb.feature.today.focusSharedKey
import com.bejonb.ui.designsystem.LocalBejonbBottomContentInset
import com.bejonb.ui.designsystem.bejonbBottomContentInsetDp
import com.bejonb.domain.text.bidiIsolate
import com.bejonb.domain.text.toPersianDigits
import com.bejonb.domain.text.toPersianTaskTitle
import com.bejonb.system.PomodoroPhase
import com.bejonb.system.StudyReminderScheduler
import com.bejonb.system.ErrorAttachmentStore
import com.bejonb.system.FocusTimerService
import com.bejonb.ui.designsystem.DockDestination
import com.bejonb.ui.designsystem.ExpressiveDock
import com.bejonb.ui.designsystem.FocusMiniBar
import com.bejonb.ui.designsystem.OrionMessage
import com.bejonb.ui.designsystem.BejonbTheme
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.koin.android.ext.android.inject
import org.koin.androidx.compose.koinViewModel

sealed interface OverlayDest {
    data object Settings : OverlayDest
    data class Timer(val taskId: Int) : OverlayDest
}

class MainActivity : ComponentActivity() {
    private val prefs: BejonbPreferences by inject()
    private val attachmentStore: ErrorAttachmentStore by inject()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val snapShortcut = intent?.action == "com.bejonb.action.SNAP_ERROR"

        setContent {
            val settings by prefs.settings.collectAsStateWithLifecycle(initialValue = BejonbSettings())
            LaunchedEffect(settings.reminderEnabled, settings.reminderHour, settings.reminderMinute) {
                StudyReminderScheduler.sync(
                    this@MainActivity,
                    settings.reminderEnabled,
                    settings.reminderHour,
                    settings.reminderMinute,
                )
            }
            BejonbTheme(
                darkMode = settings.darkMode,
                oledBlack = settings.oledBlack,
                dynamicColor = settings.dynamicColor,
                calmMotion = settings.calmMotion,
                accentPreset = settings.accentPreset,
            ) {
                BejonbRoot(
                    openSnapErrorOnStart = snapShortcut,
                    attachmentStore = attachmentStore,
                )
            }
        }
    }
}

@Composable
private fun BejonbRoot(
    openSnapErrorOnStart: Boolean,
    attachmentStore: ErrorAttachmentStore,
) {
    val todayVm: TodayViewModel = koinViewModel()
    val calendarVm: CalendarViewModel = koinViewModel()
    val planVm: PlanViewModel = koinViewModel()
    val errorsVm: ErrorsViewModel = koinViewModel()
    val analyticsVm: AnalyticsViewModel = koinViewModel()
    val settingsVm: SettingsViewModel = koinViewModel()
    val settingsState by settingsVm.state.collectAsStateWithLifecycle()
    val todayState by todayVm.state.collectAsStateWithLifecycle()
    val calendarState by calendarVm.state.collectAsStateWithLifecycle()
    val planState by planVm.state.collectAsStateWithLifecycle()
    val analyticsState by analyticsVm.state.collectAsStateWithLifecycle()
    val showReviewBox = settingsState.settings.reviewBoxEnabled
    val fabOnRight = settingsState.settings.fabOnRight
    var showGlobalTaskEditor by remember { mutableStateOf(false) }
    var globalTaskDraftDate by remember { mutableStateOf<java.time.LocalDate?>(todayState.selectedDate) }
    var showGlobalSubjectManager by remember { mutableStateOf(false) }
    var globalPreselectedSubjectId by remember { mutableStateOf<String?>(null) }
    var updateDialogDismissed by remember { mutableStateOf(false) }
    var activeAutoTourSection by remember { mutableStateOf<TourSection?>(null) }

    LaunchedEffect(Unit) {
        settingsVm.onIntent(SettingsIntent.CheckForUpdateSilent)
    }

    val scope = rememberCoroutineScope()
    val pagerState = rememberPagerState(
        initialPage = if (openSnapErrorOnStart && showReviewBox) 2 else 0,
        pageCount = { 4 },
    )
    var overlay by remember { mutableStateOf<OverlayDest?>(null) }

    BackHandler(enabled = overlay != null || pagerState.currentPage != 0) {
        if (overlay != null) {
            overlay = null
        } else {
            scope.launch { pagerState.animateScrollToPage(0) }
        }
    }

    LaunchedEffect(openSnapErrorOnStart) {
        if (openSnapErrorOnStart) {
            if (showReviewBox) {
                planVm.onIntent(PlanIntent.SetViewMode(PlanViewMode.REVIEW))
            }
            errorsVm.onIntent(ErrorsIntent.OpenCapture(true))
        }
    }

    // G20: queued messages (no overwrite), optional action (Undo), longer dwell when actionable.
    val messages = remember { mutableStateListOf<BejonbMessage>() }
    val postMessage: (BejonbMessage) -> Unit = { m ->
        val duplicate = m.onAction == null && messages.any { it.onAction == null && it.text == m.text }
        if (!duplicate) {
            messages.add(m)
            while (messages.size > 3) messages.removeAt(1)
        }
    }
    val currentMessage = messages.firstOrNull()
    val a11yManager = LocalAccessibilityManager.current
    LaunchedEffect(currentMessage) {
        if (currentMessage != null) {
            val baseTimeout = if (currentMessage.onAction != null) 6000L else 3200L
            val effectiveTimeout = a11yManager?.calculateRecommendedTimeoutMillis(
                originalTimeoutMillis = baseTimeout,
                containsIcons = true,
                containsText = true,
                containsControls = currentMessage.onAction != null,
            ) ?: baseTimeout
            delay(effectiveTimeout)
            messages.remove(currentMessage)
        }
    }
    val undoLabel = stringResource(R.string.action_undo)
    val postUndo: (String, () -> Unit) -> Unit = { text, undo ->
        postMessage(BejonbMessage(text, actionLabel = undoLabel, onAction = undo))
    }

    var dockVisible by remember { mutableStateOf(true) }
    val timerState by FocusTimerService.timerState.collectAsStateWithLifecycle()
    var lastTimerTaskId by remember { mutableIntStateOf(-1) }
    if (overlay is OverlayDest.Timer) {
        lastTimerTaskId = (overlay as OverlayDest.Timer).taskId
    } else if (timerState.isRunning) {
        lastTimerTaskId = timerState.taskId ?: -1
    }
    var showMiniBarCancelConfirm by remember { mutableStateOf(false) }
    LaunchedEffect(timerState.isRunning) {
        if (!timerState.isRunning) showMiniBarCancelConfirm = false
    }
    val showMiniBar = timerState.isRunning && overlay !is OverlayDest.Timer
    val showDock = dockVisible && overlay == null
    val miniBarBottom by animateDpAsState(
        targetValue = if (showDock) 88.dp else 16.dp,
        animationSpec = spring(dampingRatio = Spring.DampingRatioNoBouncy, stiffness = 520f),
        label = "miniBarBottom",
    )
    // B4: never strand the user without navigation — a new page (which may be too
    // short to scroll) or a closed overlay always brings the dock back.
    LaunchedEffect(pagerState.currentPage, overlay) {
        dockVisible = true
    }
    val hideOnScroll = remember {
        object : NestedScrollConnection {
            override fun onPreScroll(available: Offset, source: NestedScrollSource): Offset {
                if (available.y < -14f) dockVisible = false
                else if (available.y > 14f) dockVisible = true
                return Offset.Zero
            }
        }
    }

    val dockLabels = listOf(
        stringResource(R.string.tab_today),
        stringResource(R.string.tab_calendar),
        stringResource(R.string.tab_plan),
        stringResource(R.string.tab_analytics),
    )
    val destinations = remember(dockLabels) {
        listOf(
            DockDestination("today", dockLabels[0], Icons.Rounded.Today),
            DockDestination("calendar", dockLabels[1], Icons.Rounded.CalendarMonth),
            DockDestination("plan", dockLabels[2], Icons.Rounded.ViewAgenda),
            DockDestination("analytics", dockLabels[3], Icons.Rounded.Analytics),
        )
    }

    val tabScrollSpec = spring<Float>(
        dampingRatio = Spring.DampingRatioNoBouncy,
        stiffness = 520f,
    )
    val overlaySpatial = MaterialTheme.motionScheme.defaultSpatialSpec<androidx.compose.ui.unit.IntOffset>()
    val overlayFade = MaterialTheme.motionScheme.defaultEffectsSpec<Float>()

    Surface(
        modifier = Modifier.fillMaxSize(),
        color = MaterialTheme.colorScheme.background,
    ) {
        SharedTransitionLayout {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .nestedScroll(hideOnScroll),
            ) {
            val bottomInsetDp = bejonbBottomContentInsetDp(
                showDock = showDock,
                showMiniBar = showMiniBar,
                showMessage = currentMessage != null,
            ).dp
            CompositionLocalProvider(LocalBejonbBottomContentInset provides bottomInsetDp) {
            HorizontalPager(
                state = pagerState,
                beyondViewportPageCount = 4,
                userScrollEnabled = true,
                modifier = Modifier.fillMaxSize(),
            ) { page ->
                when {
                    page == 0 -> TodayRoute(
                        viewModel = todayVm,
                        sharedScope = this@SharedTransitionLayout,
                        openTimerTaskId = (overlay as? OverlayDest.Timer)?.taskId,
                        onOpenTimer = { id -> overlay = OverlayDest.Timer(id) },
                        onOpenSettings = { overlay = OverlayDest.Settings },
                        onShowMessage = { postMessage(BejonbMessage(it)) },
                        onShowUndo = postUndo,
                    )
                    page == 1 -> CalendarRoute(
                        viewModel = calendarVm,
                        onOpenSettings = { overlay = OverlayDest.Settings },
                    )
                    page == 2 -> PlanRoute(
                        viewModel = planVm,
                        onOpenSettings = { overlay = OverlayDest.Settings },
                        onShowMessage = { postMessage(BejonbMessage(it)) },
                        onShowUndo = postUndo,
                        reviewBoxEnabled = showReviewBox,
                        onStartFocus = { occ -> todayVm.onIntent(TodayIntent.StartFocus(occ)) },
                        onStartPomodoro = { occ -> todayVm.onIntent(TodayIntent.StartPomodoro(occurrence = occ)) },
                        reviewContent = { onSessionChange ->
                            ErrorsRoute(
                                viewModel = errorsVm,
                                attachmentStore = attachmentStore,
                                onShowMessage = { postMessage(BejonbMessage(it)) },
                                onShowUndo = postUndo,
                                embedded = true,
                                onSessionChange = onSessionChange,
                            )
                        },
                    )
                    else -> AnalyticsRoute(
                        viewModel = analyticsVm,
                        onOpenSettings = { overlay = OverlayDest.Settings },
                        onShowMessage = { postMessage(BejonbMessage(it)) },
                    )
                }
            }

            }

            Row(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .navigationBarsPadding()
                    .padding(bottom = 16.dp, start = 12.dp, end = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                val addTaskFab: @Composable () -> Unit = {
                    AnimatedVisibility(
                        visible = showDock,
                        enter = fadeIn(tween(180)) + scaleIn(tween(180), initialScale = 0.8f),
                        exit = fadeOut(tween(140)) + scaleOut(tween(140), targetScale = 0.8f),
                        modifier = Modifier.requiredSize(58.dp),
                    ) {
                        Surface(
                            onClick = {
                                globalTaskDraftDate = resolveFabDraftDateOrNull(
                                    page = pagerState.targetPage,
                                    todayDate = todayState.selectedDate,
                                    calendarDate = calendarState.selectedDate,
                                    planDate = planState.selectedDate,
                                    planIsInbox = planState.isInboxSection,
                                )
                                showGlobalTaskEditor = true
                            },
                            shape = CircleShape,
                            modifier = Modifier.requiredSize(58.dp),
                            color = MaterialTheme.colorScheme.primaryContainer,
                            contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                            shadowElevation = 6.dp,
                            tonalElevation = 4.dp,
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    imageVector = Icons.Rounded.Add,
                                    contentDescription = "افزودن وظیفه",
                                    modifier = Modifier.size(26.dp),
                                )
                            }
                        }
                    }
                }
                if (fabOnRight) {
                    addTaskFab()
                }
                ExpressiveDock(
                    destinations = destinations,
                    currentIndex = pagerState.targetPage,
                    visible = showDock,
                    onSelectIndex = { idx ->
                        scope.launch {
                            dockVisible = true
                            pagerState.animateScrollToPage(idx, animationSpec = tabScrollSpec)
                        }
                    },
                    modifier = Modifier.weight(1f, fill = false),
                )
                if (!fabOnRight) {
                    addTaskFab()
                }
            }

            AnimatedVisibility(
                visible = showMiniBar,
                enter = fadeIn(tween(200)),
                exit = fadeOut(tween(180)),
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .navigationBarsPadding()
                    .padding(horizontal = 16.dp)
                    .padding(bottom = miniBarBottom),
            ) {
                val mins = timerState.remainingSeconds / 60
                val secs = timerState.remainingSeconds % 60
                val countdown = "${mins.toString().padStart(2, '0').toPersianDigits()}:${secs.toString().padStart(2, '0').toPersianDigits()}"
                val progress = if (timerState.totalSeconds <= 0) 0f
                else ((timerState.totalSeconds - timerState.remainingSeconds).toFloat() / timerState.totalSeconds).coerceIn(0f, 1f)
                val containerSharedMod = with(this@SharedTransitionLayout) {
                    Modifier.sharedBounds(
                        sharedContentState = rememberSharedContentState(key = focusSharedKey(timerState.taskId ?: -1)),
                        animatedVisibilityScope = this@AnimatedVisibility,
                        enter = fadeIn(),
                        exit = fadeOut(),
                        boundsTransform = { _, _ -> spring(dampingRatio = 0.86f, stiffness = 380f) },
                        resizeMode = SharedTransitionScope.ResizeMode.scaleToBounds(ContentScale.Crop, Alignment.Center),
                        clipInOverlayDuringTransition = OverlayClip(CircleShape),
                    )
                }
                val isBreak = timerState.isPomodoroMode && timerState.pomodoroPhase != PomodoroPhase.WORK
                val phaseLabel = if (timerState.isPomodoroMode) {
                    if (isBreak) "استراحت" else "دور ${timerState.pomodoroRound.toPersianDigits()}"
                } else {
                    null
                }
                FocusMiniBar(
                    title = timerState.taskTitle.ifBlank { stringResource(R.string.focus_default_title) }
                        .toPersianTaskTitle().bidiIsolate(),
                    countdownText = countdown,
                    progress = progress,
                    isPaused = timerState.isPaused,
                    phaseLabel = phaseLabel,
                    isBreak = isBreak,
                    onOpenTimer = { overlay = OverlayDest.Timer(timerState.taskId ?: -1) },
                    onTogglePause = { todayVm.onIntent(TodayIntent.TogglePauseTimer) },
                    onAdd1Min = { todayVm.onIntent(TodayIntent.Add1MinTimer) },
                    onCancelTimer = { showMiniBarCancelConfirm = true },
                    modifier = containerSharedMod,
                )
            }

            AnimatedVisibility(
                visible = overlay == OverlayDest.Settings,
                enter = slideInVertically(overlaySpatial) { it / 6 } + fadeIn(overlayFade),
                exit = slideOutVertically(overlaySpatial) { it / 6 } + fadeOut(overlayFade),
            ) {
                SettingsScreen(
                    viewModel = settingsVm,
                    onBack = { overlay = null },
                    onShowMessage = { postMessage(BejonbMessage(it)) },
                )
            }

            AnimatedVisibility(
                visible = overlay is OverlayDest.Timer,
                enter = fadeIn(tween(220)) + scaleIn(initialScale = 0.94f),
                exit = if (timerState.isRunning) {
                    fadeOut(tween(200))
                } else {
                    slideOutVertically(overlaySpatial) { it / 8 } + scaleOut(targetScale = 0.88f) + fadeOut(tween(200))
                },
            ) {
                FocusTimerScreen(
                    taskId = lastTimerTaskId,
                    viewModel = todayVm,
                    sharedScope = this@SharedTransitionLayout,
                    animatedScope = this@AnimatedVisibility,
                    onBack = { overlay = null },
                )
            }

            if (showMiniBarCancelConfirm) {
                CancelFocusConfirmDialog(
                    onDismiss = { showMiniBarCancelConfirm = false },
                    onConfirmCancel = {
                        showMiniBarCancelConfirm = false
                        todayVm.onIntent(TodayIntent.CancelTimer)
                    },
                )
            }

            if (showGlobalTaskEditor) {
                TaskEditorSheet(
                    initialItem = null,
                    subjects = todayState.subjects,
                    defaultDate = globalTaskDraftDate?.toString(),
                    preselectedSubjectId = globalPreselectedSubjectId,
                    reviewBoxEnabled = showReviewBox,
                    onDismiss = {
                        showGlobalTaskEditor = false
                        globalPreselectedSubjectId = null
                    },
                    onSave = { item ->
                        todayVm.onIntent(TodayIntent.SaveStudyItem(item))
                        postMessage(BejonbMessage("وظیفه ذخیره شد"))
                        globalPreselectedSubjectId = null
                    },
                    onDuplicate = { copy -> todayVm.onIntent(TodayIntent.SaveStudyItem(copy)) },
                    onDelete = { id -> todayVm.onIntent(TodayIntent.DeleteStudyItem(id)) },
                    onRequestNewSubject = { showGlobalSubjectManager = true },
                )
            }

            if (showGlobalSubjectManager) {
                SubjectManagerSheet(
                    initialSubject = null,
                    existingCount = todayState.subjects.size,
                    onDismiss = { showGlobalSubjectManager = false },
                    onSave = { subject ->
                        todayVm.onIntent(TodayIntent.SaveSubject(subject))
                        globalPreselectedSubjectId = subject.id
                        showGlobalSubjectManager = false
                    },
                )
            }

            val availUpd = settingsState.availableUpdate
            val showUpdateDialog = availUpd != null && !updateDialogDismissed && overlay == null
            val autoTourCandidate = resolveAutoTourSection(
                settingsLoaded = settingsState.settingsLoaded,
                tourProgressLoaded = settingsState.tourProgressLoaded,
                tourAutoEnabled = settingsState.settings.tourAutoEnabled,
                isDemoMode = settingsState.settings.isDemoMode,
                isBlockedByModal = todayState.showOnboarding ||
                    showUpdateDialog ||
                    showGlobalTaskEditor ||
                    showGlobalSubjectManager ||
                    showMiniBarCancelConfirm,
                overlay = overlay,
                page = pagerState.currentPage,
                showReviewBox = showReviewBox,
                planViewMode = planState.viewMode,
                tourProgress = settingsState.tourProgress,
            )
            LaunchedEffect(autoTourCandidate, settingsState.settings.tourAutoEnabled) {
                if (!settingsState.settings.tourAutoEnabled || autoTourCandidate == null) {
                    activeAutoTourSection = null
                    return@LaunchedEffect
                }
                delay(800L)
                activeAutoTourSection = autoTourCandidate
            }
            activeAutoTourSection?.let { section ->
                val saved = settingsState.tourProgress[section.key]
                val resumeStep = if (saved?.first == TourStatus.IN_PROGRESS.name) {
                    saved.second
                } else {
                    null
                }
                val isEmptyState = when (section) {
                    TourSection.TODAY -> !todayState.hasTasksForDay
                    TourSection.ANALYTICS -> analyticsState.overallDoneTasks == 0 && analyticsState.todayStudyMinutes == 0
                    else -> false
                }
                SectionTourSheet(
                    section = section,
                    isEmptyState = isEmptyState,
                    initialStepId = resumeStep,
                    onStepShown = { sec, stepId ->
                        settingsVm.onIntent(
                            SettingsIntent.UpdateTourProgress(
                                sectionKey = sec.key,
                                status = TourStatus.IN_PROGRESS.name,
                                lastStepId = stepId,
                            ),
                        )
                    },
                    onDisableAutoTours = {
                        settingsVm.onIntent(SettingsIntent.SetTourAutoEnabled(false))
                    },
                    onComplete = { sec ->
                        settingsVm.onIntent(
                            SettingsIntent.UpdateTourProgress(
                                sectionKey = sec.key,
                                status = TourStatus.COMPLETED.name,
                                lastStepId = null,
                            ),
                        )
                        activeAutoTourSection = null
                    },
                    onSkip = { sec, lastStepId ->
                        settingsVm.onIntent(
                            SettingsIntent.UpdateTourProgress(
                                sectionKey = sec.key,
                                status = TourStatus.SKIPPED.name,
                                lastStepId = lastStepId,
                            ),
                        )
                        activeAutoTourSection = null
                    },
                )
            }
            if (showUpdateDialog) {
                AlertDialog(
                    onDismissRequest = { if (!settingsState.isDownloadingUpdate) updateDialogDismissed = true },
                    title = { Text("نسخه جدید ${availUpd.versionTag}") },
                    text = {
                        androidx.compose.foundation.layout.Column(
                            verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp),
                        ) {
                            Text(
                                text = availUpd.releaseNotes.ifBlank { "به‌روزرسانی جدید Bejonb آماده دانلود و نصب است." }
                                    .take(260),
                                style = MaterialTheme.typography.bodySmall,
                            )
                            if (settingsState.isDownloadingUpdate) {
                                LinearProgressIndicator(
                                    progress = { settingsState.downloadProgress },
                                    modifier = Modifier.fillMaxWidth(),
                                )
                                Text(
                                    text = "${(settingsState.downloadProgress * 100).toInt().toPersianDigits()}٪ دانلود شده",
                                    style = MaterialTheme.typography.labelSmall,
                                )
                            }
                        }
                    },
                    confirmButton = {
                        Button(
                            onClick = { settingsVm.onIntent(SettingsIntent.DownloadAndInstallUpdate) },
                            enabled = !settingsState.isDownloadingUpdate,
                        ) {
                            Text(if (settingsState.isDownloadingUpdate) "در حال دانلود..." else "دانلود و نصب")
                        }
                    },
                    dismissButton = {
                        if (!settingsState.isDownloadingUpdate) {
                            TextButton(onClick = { updateDialogDismissed = true }) {
                                Text("بعداً")
                            }
                        }
                    },
                )
            }

            currentMessage?.let { msg ->
                val messageBottom = when {
                    overlay != null -> 16.dp
                    showMiniBar && showDock -> 144.dp
                    showDock || showMiniBar -> 88.dp
                    else -> 16.dp
                }
                OrionMessage(
                    message = msg.text,
                    actionLabel = msg.actionLabel,
                    onAction = msg.onAction?.let { act -> { act(); messages.remove(msg) } },
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .navigationBarsPadding()
                        .padding(bottom = messageBottom),
                )
            }
        }
    }
    }
}

internal fun resolveFabDraftDate(
    page: Int,
    todayDate: java.time.LocalDate,
    calendarDate: java.time.LocalDate,
    planDate: java.time.LocalDate,
    actualToday: java.time.LocalDate = java.time.LocalDate.now(),
): java.time.LocalDate = when (page) {
    1 -> calendarDate
    2 -> planDate
    3 -> actualToday
    else -> todayDate
}

internal fun resolveFabDraftDateOrNull(
    page: Int,
    todayDate: java.time.LocalDate,
    calendarDate: java.time.LocalDate,
    planDate: java.time.LocalDate,
    actualToday: java.time.LocalDate = java.time.LocalDate.now(),
    planIsInbox: Boolean = false,
): java.time.LocalDate? = if (page == 2 && planIsInbox) {
    null
} else {
    resolveFabDraftDate(
        page = page,
        todayDate = todayDate,
        calendarDate = calendarDate,
        planDate = planDate,
        actualToday = actualToday,
    )
}

internal fun resolveAutoTourSection(
    settingsLoaded: Boolean,
    tourProgressLoaded: Boolean,
    tourAutoEnabled: Boolean,
    isDemoMode: Boolean,
    isBlockedByModal: Boolean,
    overlay: OverlayDest?,
    page: Int,
    showReviewBox: Boolean,
    planViewMode: PlanViewMode,
    tourProgress: Map<String, Pair<String, String?>>,
): TourSection? {
    if (!settingsLoaded || !tourProgressLoaded || !tourAutoEnabled || isDemoMode || isBlockedByModal) {
        return null
    }
    val candidate = when {
        overlay == OverlayDest.Settings -> TourSection.SETTINGS
        overlay is OverlayDest.Timer -> TourSection.FOCUS
        page == 0 -> TourSection.TODAY
        page == 1 -> TourSection.CALENDAR
        page == 2 && showReviewBox && planViewMode == PlanViewMode.REVIEW -> TourSection.REVIEW
        page == 2 -> TourSection.PLAN
        page == 3 -> TourSection.ANALYTICS
        else -> null
    } ?: return null

    val status = tourProgress[candidate.key]?.first
    return if (status == TourStatus.COMPLETED.name || status == TourStatus.SKIPPED.name) {
        null
    } else {
        candidate
    }
}
