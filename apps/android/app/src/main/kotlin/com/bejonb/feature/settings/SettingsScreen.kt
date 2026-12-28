package com.bejonb.feature.settings

import com.bejonb.ui.designsystem.BejonbShapes
import android.Manifest
import android.content.Intent
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.HelpOutline
import androidx.compose.material.icons.automirrored.rounded.VolumeUp
import androidx.compose.material.icons.rounded.Animation
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.BrightnessMedium
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.AccessTime
import androidx.compose.material.icons.rounded.CloudDone
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.ColorLens
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.QueryStats
import androidx.compose.material.icons.rounded.Repeat
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Security
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material.icons.rounded.Sync
import androidx.compose.material.icons.rounded.SystemUpdate
import androidx.compose.material.icons.rounded.Today
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.UploadFile
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.TextButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import kotlinx.coroutines.launch
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.core.app.NotificationManagerCompat
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.bejonb.BuildConfig
import com.bejonb.domain.date.OccasionCategory
import com.bejonb.domain.text.bidiIsolate
import com.bejonb.domain.text.toPersianDigits
import com.bejonb.system.DistractionTracker
import com.bejonb.ui.designsystem.ArtBadge
import com.bejonb.ui.designsystem.ExpressiveHeroHeader
import com.bejonb.ui.designsystem.BejonbAccentPreset
import com.bejonb.ui.designsystem.BejonbAccentPresets
import com.bejonb.ui.designsystem.BejonbHaptics
import com.bejonb.ui.designsystem.BejonbTimePickerDialog
import com.bejonb.ui.designsystem.SegmentedActionRow
import com.bejonb.ui.designsystem.SegmentedBlock
import com.bejonb.ui.designsystem.SegmentedGroup
import com.bejonb.ui.designsystem.SegmentedSwitchRow
import com.bejonb.ui.designsystem.StatusPill
import com.bejonb.ui.designsystem.contrastInk

@Composable
fun SettingsScreen(
    viewModel: SettingsViewModel,
    onBack: () -> Unit,
    onShowMessage: (String) -> Unit,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    var url by remember(state.settings.workerBaseUrl) { mutableStateOf(state.settings.workerBaseUrl) }
    var password by remember { mutableStateOf("") }

    var reveal by rememberSaveable { mutableStateOf(false) }
    var showCalendarSyncSheet by remember { mutableStateOf(false) }
    var showOnboardingReplay by remember { mutableStateOf(false) }
    var showAiSettingsSheet by remember { mutableStateOf(false) }
    val context = LocalContext.current
    val tracker = remember(context) { DistractionTracker(context.applicationContext) }
    var usageGranted by remember { mutableStateOf(tracker.hasUsageAccess()) }
    var notificationsGranted by remember {
        mutableStateOf(NotificationManagerCompat.from(context).areNotificationsEnabled())
    }
    var showReminderTimePicker by remember { mutableStateOf(false) }
    LifecycleResumeEffect(Unit) {
        usageGranted = tracker.hasUsageAccess()
        notificationsGranted = NotificationManagerCompat.from(context).areNotificationsEnabled()
        onPauseOrDispose { }
    }
    val openSystemSettings: (() -> Unit) -> Unit = { open ->
        runCatching(open).onFailure { onShowMessage("صفحه تنظیمات سیستم باز نشد") }
    }
    val uriHandler = LocalUriHandler.current
    val openExternalUrl: (String) -> Unit = { targetUrl ->
        runCatching { uriHandler.openUri(targetUrl) }
            .onFailure { onShowMessage("باز کردن لینک انجام نشد") }
    }

    val planPicker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) viewModel.onIntent(SettingsIntent.ImportPlanUri(uri))
    }
    val backupExporter = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        if (uri != null) viewModel.onIntent(SettingsIntent.ExportBackupUri(uri))
    }
    var showTourPicker by remember { mutableStateOf(false) }
    var activeTourSection by remember { mutableStateOf<com.bejonb.feature.common.TourSection?>(null) }
    var icsExportDate by remember { mutableStateOf(java.time.LocalDate.now()) }
    val icsExporter = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/calendar")) { uri ->
        if (uri != null) viewModel.onIntent(SettingsIntent.ExportDayIcsUri(icsExportDate, uri))
    }
    val backupImporter = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) viewModel.onIntent(SettingsIntent.ImportBackupUri(uri))
    }

    state.pendingBackupPreview?.let { (_, stats) ->
        AlertDialog(
            onDismissRequest = { viewModel.onIntent(SettingsIntent.DismissBackupPreview) },
            title = { Text("بازیابی نسخه پشتیبان") },
            text = {
                Text(
                    buildString {
                        append("${stats.itemsCount.toPersianDigits()} وظیفه\n")
                        append("${stats.subjectsCount.toPersianDigits()} گروه\n")
                        append("${stats.sessionsCount.toPersianDigits()} جلسه تمرکز\n")
                        append("${stats.errorCardsCount.toPersianDigits()} کارت مرور\n\n")
                        append("این اطلاعات با داده‌های فعلیت ادغام می‌شه.")
                    }
                )
            },
            confirmButton = {
                TextButton(onClick = { viewModel.onIntent(SettingsIntent.ConfirmBackupRestore) }) {
                    Text("بازیابی")
                }
            },
            dismissButton = {
                TextButton(onClick = { viewModel.onIntent(SettingsIntent.DismissBackupPreview) }) {
                    Text("انصراف")
                }
            },
        )
    }
    val notifPermissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        notificationsGranted = granted || NotificationManagerCompat.from(context).areNotificationsEnabled()
    }

    LaunchedEffect(Unit) {
        viewModel.effects.collect { effect ->
            when (effect) {
                is SettingsEffect.ShowMessage -> onShowMessage(effect.text)
                is SettingsEffect.ShowError -> onShowMessage(effect.error.userMessageFa)
            }
        }
    }

    val cs = MaterialTheme.colorScheme
    val isDarkEffective = when (state.settings.darkMode) {
        "dark" -> true
        "light" -> false
        else -> isSystemInDarkTheme()
    }

    var expandedGroupKey by rememberSaveable { mutableStateOf<String?>(SettingsGroupId.TODAY.key) }
    val listState = rememberLazyListState()
    val coroutineScope = rememberCoroutineScope()
    val toggleGroup: (SettingsGroupId, Int) -> Unit = { group, itemIndex ->
        val current = SettingsGroupId.entries.firstOrNull { it.key == expandedGroupKey }
        val next = toggleSettingsGroup(current, group)
        expandedGroupKey = next?.key
        if (next != null) {
            coroutineScope.launch {
                listState.animateScrollToItem(itemIndex)
            }
        }
    }

    Surface(
        modifier = Modifier.fillMaxSize(),
        color = cs.background,
    ) {
        LazyColumn(
            state = listState,
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding(),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            item(key = "hero") {
                ExpressiveHeroHeader(
                    title = "تنظیمات و همگام‌سازی",
                    subtitle = "شخصی‌سازی رنگ‌ها، حرکت و اتصال ابری",
                    onBack = onBack,
                    emblemIcon = Icons.Rounded.Tune,
                )
            }

            // 1. امروز و برنامه‌ریزی
            item(key = SettingsGroupId.TODAY.key) {
                SettingsAccordionSection(
                    group = SettingsGroupId.TODAY,
                    subtitle = "هدف تمرکز روزانه، جعبه مرور و چیدمان دکمه افزودن",
                    icon = Icons.Rounded.Today,
                    iconContainerColor = cs.primaryContainer,
                    iconContentColor = cs.onPrimaryContainer,
                    expanded = expandedGroupKey == SettingsGroupId.TODAY.key,
                    onToggle = { toggleGroup(SettingsGroupId.TODAY, 1) },
                ) {
                    SegmentedGroup(title = null) {
                        SegmentedBlock {
                            var goalDraft by remember(state.settings.dailyFocusGoalMinutes) {
                                mutableStateOf(
                                    if (state.settings.dailyFocusGoalMinutes > 0) {
                                        state.settings.dailyFocusGoalMinutes.toString()
                                    } else {
                                        ""
                                    },
                                )
                            }
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 16.dp, vertical = 12.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Text(
                                    text = "هدف روزانهٔ تمرکز",
                                    style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                                )
                                Text(
                                    text = "دقیقه در روز (۰ تا ۷۲۰). برای برداشتن هدف، مقدار رو خالی یا ۰ بذار.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = cs.onSurfaceVariant,
                                )
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    OutlinedTextField(
                                        value = goalDraft,
                                        onValueChange = { raw ->
                                            goalDraft = raw.filter { it.isDigit() || it in '۰'..'۹' || it in '٠'..'٩' }.take(3)
                                        },
                                        label = { Text("دقیقه") },
                                        singleLine = true,
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                        modifier = Modifier.weight(1f),
                                    )
                                    Button(
                                        onClick = {
                                            val normalized = goalDraft.map { ch ->
                                                when (ch) {
                                                    in '۰'..'۹' -> '0' + (ch - '۰')
                                                    in '٠'..'٩' -> '0' + (ch - '٠')
                                                    else -> ch
                                                }
                                            }.joinToString("").toIntOrNull() ?: 0
                                            viewModel.onIntent(SettingsIntent.SetDailyStudyGoal(normalized.coerceIn(0, 720)))
                                        },
                                    ) {
                                        Text("ذخیرهٔ هدف")
                                    }
                                }
                                if (state.settings.dailyFocusGoalMinutes > 0) {
                                    TextButton(
                                        onClick = { viewModel.onIntent(SettingsIntent.SetDailyStudyGoal(0)) },
                                    ) {
                                        Text("برداشتن هدف")
                                    }
                                }
                            }
                        }

                        SegmentedSwitchRow(
                            title = "جعبه مرور هوشمند",
                            subtitle = "بخش مرور با تکرار بافاصله در تب برنامه‌ریز",
                            icon = Icons.Rounded.Repeat,
                            iconContainerColor = cs.primaryContainer,
                            iconContentColor = cs.onPrimaryContainer,
                            checked = state.settings.reviewBoxEnabled,
                            onCheckedChange = { viewModel.onIntent(SettingsIntent.SetReviewBoxEnabled(it)) },
                        )
                        SegmentedSwitchRow(
                            title = if (state.settings.fabOnRight) {
                                "دکمه افزودن وظیفه در سمت راست"
                            } else {
                                "دکمه افزودن وظیفه در سمت چپ"
                            },
                            subtitle = "برای جابه‌جایی دکمه + بین راست و چپ ضربه بزن",
                            icon = Icons.Rounded.SwapHoriz,
                            iconContainerColor = cs.secondaryContainer,
                            iconContentColor = cs.onSecondaryContainer,
                            checked = state.settings.fabOnRight,
                            onCheckedChange = { viewModel.onIntent(SettingsIntent.SetFabOnRight(it)) },
                        )
                        if (state.isPersonalEdition) {
                            SegmentedActionRow(
                                title = "برنامه مطالعه · نسخه ${state.planVersion.toPersianDigits()}",
                                subtitle = "کد یکتا: ${state.planChecksum.bidiIsolate()}",
                                icon = Icons.Rounded.CalendarMonth,
                                iconContainerColor = cs.primaryContainer,
                                iconContentColor = cs.onPrimaryContainer,
                                onClick = { planPicker.launch(arrayOf("application/json")) },
                                trailing = {
                                    Surface(
                                        shape = BejonbShapes.Chip,
                                        color = cs.surfaceContainerHighest,
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                                        ) {
                                            Icon(Icons.Rounded.UploadFile, contentDescription = null, modifier = Modifier.size(16.dp))
                                            Text("بارگذاری JSON", style = MaterialTheme.typography.labelMedium)
                                        }
                                    }
                                },
                            )
                        }
                    }
                }
            }

            // 2. تمرکز و صدا
            item(key = SettingsGroupId.FOCUS.key) {
                SettingsAccordionSection(
                    group = SettingsGroupId.FOCUS,
                    subtitle = "افکت‌های صوتی، زنگ پایان تایمر و بازخورد تمرکز",
                    icon = Icons.AutoMirrored.Rounded.VolumeUp,
                    iconContainerColor = cs.tertiaryContainer,
                    iconContentColor = cs.onTertiaryContainer,
                    expanded = expandedGroupKey == SettingsGroupId.FOCUS.key,
                    onToggle = { toggleGroup(SettingsGroupId.FOCUS, 2) },
                ) {
                    SegmentedGroup(title = null) {
                        SegmentedSwitchRow(
                            title = "افکت‌های صوتی تمرکز و تیک",
                            subtitle = "زنگ پایان تایمر و صدای قلم هنگام تیک‌زدن وظایف",
                            icon = Icons.AutoMirrored.Rounded.VolumeUp,
                            iconContainerColor = cs.tertiaryContainer,
                            iconContentColor = cs.onTertiaryContainer,
                            checked = state.settings.soundEffectsEnabled,
                            onCheckedChange = { viewModel.onIntent(SettingsIntent.SetSoundEffectsEnabled(it)) },
                        )

                        AnimatedVisibility(visible = state.settings.soundEffectsEnabled) {
                            SegmentedBlock {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 16.dp, vertical = 14.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    Text(
                                        text = "صدای پایان تمرکز",
                                        style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                                    )
                                    val bells = listOf(
                                        "chime" to "چایم ملایم",
                                        "bell" to "زنگ کلاسیک",
                                        "ping" to "پینگ شفاف",
                                    )
                                    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                                        bells.forEachIndexed { idx, (key, label) ->
                                            SegmentedButton(
                                                selected = state.settings.finishBellStyle == key,
                                                onClick = { viewModel.onIntent(SettingsIntent.SetFinishBellStyle(key)) },
                                                shape = SegmentedButtonDefaults.itemShape(index = idx, count = bells.size),
                                            ) {
                                                Text(label, maxLines = 1, softWrap = false)
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // 3. یادآوری و اعلان‌ها
            item(key = SettingsGroupId.REMINDERS.key) {
                SettingsAccordionSection(
                    group = SettingsGroupId.REMINDERS,
                    subtitle = if (state.settings.reminderEnabled) {
                        val hh = state.settings.reminderHour.toString().padStart(2, '0').toPersianDigits()
                        val mm = state.settings.reminderMinute.toString().padStart(2, '0').toPersianDigits()
                        "یادآور روزانه فعال · $hh:$mm"
                    } else {
                        "یادآور شروع مطالعه و مجوز اعلان‌های گوشی"
                    },
                    icon = Icons.Rounded.NotificationsActive,
                    iconContainerColor = cs.secondaryContainer,
                    iconContentColor = cs.onSecondaryContainer,
                    expanded = expandedGroupKey == SettingsGroupId.REMINDERS.key,
                    onToggle = { toggleGroup(SettingsGroupId.REMINDERS, 3) },
                ) {
                    SegmentedGroup(title = null) {
                        SegmentedSwitchRow(
                            title = "یادآور روزانه شروع مطالعه",
                            subtitle = if (state.settings.reminderEnabled) {
                                val hh = state.settings.reminderHour.toString().padStart(2, '0').toPersianDigits()
                                val mm = state.settings.reminderMinute.toString().padStart(2, '0').toPersianDigits()
                                "هر روز ساعت $hh:$mm یادآوری می‌شود"
                            } else {
                                "ارسال اعلان ملایم روزانه در ساعت دلخواه"
                            },
                            icon = Icons.Rounded.NotificationsActive,
                            iconContainerColor = cs.secondaryContainer,
                            iconContentColor = cs.onSecondaryContainer,
                            checked = state.settings.reminderEnabled,
                            onCheckedChange = { enabled ->
                                if (enabled && !notificationsGranted && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                    notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                }
                                viewModel.onIntent(SettingsIntent.SetReminderEnabled(enabled))
                            },
                        )

                        AnimatedVisibility(visible = state.settings.reminderEnabled) {
                            SegmentedBlock {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 16.dp, vertical = 14.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Text(
                                            text = "ساعت یادآور",
                                            style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                                        )
                                        val hh = state.settings.reminderHour.toString().padStart(2, '0').toPersianDigits()
                                        val mm = state.settings.reminderMinute.toString().padStart(2, '0').toPersianDigits()
                                        Surface(
                                            onClick = { showReminderTimePicker = true },
                                            shape = CircleShape,
                                            color = cs.primaryContainer,
                                        ) {
                                            Row(
                                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                            ) {
                                                Icon(
                                                    Icons.Rounded.AccessTime,
                                                    contentDescription = null,
                                                    modifier = Modifier.size(16.dp),
                                                    tint = cs.onPrimaryContainer,
                                                )
                                                Text(
                                                    text = "$hh:$mm · تنظیم دقیق",
                                                    style = MaterialTheme.typography.labelLarge,
                                                    color = cs.onPrimaryContainer,
                                                )
                                            }
                                        }
                                    }
                                    val hours = listOf(9 to "۰۹:۰۰", 14 to "۱۴:۰۰", 17 to "۱۷:۰۰", 21 to "۲۱:۰۰")
                                    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                                        hours.forEachIndexed { idx, (hour, label) ->
                                            SegmentedButton(
                                                selected = state.settings.reminderHour == hour && state.settings.reminderMinute == 0,
                                                onClick = { viewModel.onIntent(SettingsIntent.SetReminderTime(hour, 0)) },
                                                shape = SegmentedButtonDefaults.itemShape(index = idx, count = hours.size),
                                            ) {
                                                Text(label, maxLines = 1, softWrap = false)
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        PermissionSegmentRow(
                            title = "اعلان‌ها",
                            description = "یادآور مرور و پایان تایمر تمرکز",
                            icon = Icons.Rounded.Notifications,
                            granted = notificationsGranted,
                            onOpenSettings = {
                                openSystemSettings {
                                    context.startActivity(
                                        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                                            .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
                                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                                    )
                                }
                            },
                        )
                    }
                }
            }

            // 4. تقویم و مناسبت‌ها
            item(key = SettingsGroupId.CALENDAR.key) {
                SettingsAccordionSection(
                    group = SettingsGroupId.CALENDAR,
                    subtitle = "تقویم اصلی، خروجی ICS، همگام‌سازی گوشی و مناسبت‌ها",
                    icon = Icons.Rounded.CalendarMonth,
                    iconContainerColor = cs.tertiaryContainer,
                    iconContentColor = cs.onTertiaryContainer,
                    expanded = expandedGroupKey == SettingsGroupId.CALENDAR.key,
                    onToggle = { toggleGroup(SettingsGroupId.CALENDAR, 4) },
                ) {
                    SegmentedGroup(title = null) {
                        SegmentedBlock {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 16.dp, vertical = 12.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Text(
                                    text = "تقویم اصلی",
                                    style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                                )
                                Text(
                                    text = "تاریخ پررنگ تقویم رو انتخاب کن.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = cs.onSurfaceVariant,
                                )
                                val systems = listOf(
                                    "jalali" to "شمسی",
                                    "gregorian" to "میلادی",
                                    "hijri" to "قمری",
                                )
                                SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                                    systems.forEachIndexed { idx, (key, label) ->
                                        SegmentedButton(
                                            selected = state.settings.primaryCalendarSystem == key,
                                            onClick = { viewModel.onIntent(SettingsIntent.SetPrimaryCalendarSystem(key)) },
                                            shape = SegmentedButtonDefaults.itemShape(idx, systems.size),
                                        ) {
                                            Text(label)
                                        }
                                    }
                                }
                            }
                        }
                        SegmentedActionRow(
                            title = "همگام‌سازی تقویم گوشی و گوگل",
                            subtitle = if (state.settings.calendarSyncEnabled) {
                                "${state.settings.selectedCalendarIds.size.toPersianDigits()} تقویم فعال"
                            } else {
                                "نمایش رویدادهای تقویم کنار برنامه مطالعه"
                            },
                            icon = Icons.Rounded.CalendarMonth,
                            iconContainerColor = cs.tertiaryContainer,
                            iconContentColor = cs.onTertiaryContainer,
                            onClick = {
                                viewModel.onIntent(SettingsIntent.RefreshCalendars)
                                showCalendarSyncSheet = true
                            },
                        )
                        SegmentedActionRow(
                            title = "افزودن به تقویم گوشی",
                            subtitle = "از وظایف یک روز فایل تقویم بساز و توی تقویم دلخواهت بازش کن. تغییرهای بعدی خودکار منتقل نمی‌شن.",
                            icon = Icons.Rounded.UploadFile,
                            iconContainerColor = cs.secondaryContainer,
                            iconContentColor = cs.onSecondaryContainer,
                            onClick = {
                                val today = java.time.LocalDate.now()
                                icsExportDate = today
                                icsExporter.launch(com.bejonb.data.calendar.DayIcsExporter.fileNameFor(today))
                            },
                        )
                        SegmentedBlock {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 16.dp, vertical = 14.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Text(
                                    text = "مناسبت‌های تقویم",
                                    style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                                )
                                FlowRow(
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    verticalArrangement = Arrangement.spacedBy(4.dp),
                                ) {
                                    OccasionCategory.entries.forEach { cat ->
                                        val active = cat.name in state.settings.enabledOccasionCategories
                                        androidx.compose.material3.FilterChip(
                                            selected = active,
                                            onClick = { viewModel.onIntent(SettingsIntent.ToggleOccasionCategory(cat)) },
                                            label = { Text(cat.labelFa) },
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // 5. ظاهر و حرکت
            item(key = SettingsGroupId.LOOK.key) {
                SettingsAccordionSection(
                    group = SettingsGroupId.LOOK,
                    subtitle = "حالت شب/روز، پالت رنگی، OLED و کاهش انیمیشن",
                    icon = Icons.Rounded.Palette,
                    iconContainerColor = cs.primaryContainer,
                    iconContentColor = cs.onPrimaryContainer,
                    expanded = expandedGroupKey == SettingsGroupId.LOOK.key,
                    onToggle = { toggleGroup(SettingsGroupId.LOOK, 5) },
                ) {
                    SegmentedGroup(title = null) {
                        SegmentedBlock {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 16.dp, vertical = 14.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                                ) {
                                    ArtBadge(
                                        icon = Icons.Rounded.BrightnessMedium,
                                        containerColor = cs.primaryContainer,
                                        contentColor = cs.onPrimaryContainer,
                                    )
                                    Column {
                                        Text(
                                            text = "حالت نمایش",
                                            style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                                        )
                                        Text(
                                            text = "هماهنگی با سیستم یا قفل روی حالت دلخواه",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = cs.onSurfaceVariant,
                                        )
                                    }
                                }
                                val themeOptions = listOf("system" to "سیستم", "light" to "روشن", "dark" to "تیره")
                                val currentMode = state.settings.darkMode.takeIf { it == "light" || it == "dark" } ?: "system"
                                SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                                    themeOptions.forEachIndexed { index, (mode, label) ->
                                        SegmentedButton(
                                            selected = currentMode == mode,
                                            onClick = { viewModel.onIntent(SettingsIntent.SetDarkMode(mode)) },
                                            shape = SegmentedButtonDefaults.itemShape(index = index, count = themeOptions.size),
                                        ) { Text(label) }
                                    }
                                }
                            }
                        }

                        SegmentedBlock {
                            AccentPresetPickerRow(
                                selectedId = state.settings.accentPreset,
                                isDark = isDarkEffective,
                                dynamicColorActive = state.settings.dynamicColor,
                                onSelectPreset = { id -> viewModel.onIntent(SettingsIntent.SetAccentPreset(id)) },
                            )
                        }

                        SegmentedSwitchRow(
                            title = "رنگ پویا از والپیپر",
                            subtitle = "در اندروید ۱۲ و بالاتر از تم سیستم پیروی می‌کند",
                            icon = Icons.Rounded.ColorLens,
                            iconContainerColor = cs.tertiaryContainer,
                            iconContentColor = cs.onTertiaryContainer,
                            checked = state.settings.dynamicColor,
                            onCheckedChange = { viewModel.onIntent(SettingsIntent.SetDynamicColor(it)) },
                        )
                        SegmentedSwitchRow(
                            title = "مشکی مطلق OLED",
                            subtitle = "پس‌زمینه کاملاً مشکی در حالت شب برای کاهش مصرف باتری",
                            icon = Icons.Rounded.DarkMode,
                            iconContainerColor = cs.secondaryContainer,
                            iconContentColor = cs.onSecondaryContainer,
                            checked = state.settings.oledBlack,
                            onCheckedChange = { viewModel.onIntent(SettingsIntent.SetOledBlack(it)) },
                        )
                        SegmentedSwitchRow(
                            title = "حالت آرام (بدون انیمیشن)",
                            subtitle = "کاهش حرکت‌های فنری و ذرات جشن برای تمرکز بیشتر",
                            icon = Icons.Rounded.Animation,
                            iconContainerColor = cs.primaryContainer,
                            iconContentColor = cs.onPrimaryContainer,
                            checked = state.settings.calmMotion,
                            onCheckedChange = { viewModel.onIntent(SettingsIntent.SetCalmMotion(it)) },
                        )
                    }
                }
            }

            // 6. داده‌ها و حریم خصوصی
            item(key = SettingsGroupId.DATA.key) {
                SettingsAccordionSection(
                    group = SettingsGroupId.DATA,
                    subtitle = "پشتیبان‌گیری، بازیابی، هوش مصنوعی، حالت دمو و دسترسی‌ها",
                    icon = Icons.Rounded.Security,
                    iconContainerColor = cs.secondaryContainer,
                    iconContentColor = cs.onSecondaryContainer,
                    expanded = expandedGroupKey == SettingsGroupId.DATA.key,
                    onToggle = { toggleGroup(SettingsGroupId.DATA, 6) },
                ) {
                    SegmentedGroup(title = null) {
                        SegmentedActionRow(
                            title = "تهیه نسخه پشتیبان (JSON)",
                            subtitle = "ذخیره تمام وظایف، گروه‌ها و خطاها در فایل",
                            icon = Icons.Rounded.CloudDone,
                            iconContainerColor = cs.secondaryContainer,
                            iconContentColor = cs.onSecondaryContainer,
                            onClick = { backupExporter.launch("bejonb-backup.json") },
                        )
                        SegmentedActionRow(
                            title = "بازیابی از نسخه پشتیبان",
                            subtitle = "ادغام هوشمند داده‌های فایل پشتیبان",
                            icon = Icons.Rounded.Sync,
                            iconContainerColor = cs.primaryContainer,
                            iconContentColor = cs.onPrimaryContainer,
                            onClick = { backupImporter.launch(arrayOf("application/json")) },
                        )
                        SegmentedSwitchRow(
                            title = "حالت دمو (داده‌های نمونه)",
                            subtitle = "آزمایش برنامه بدون تغییر داده‌های اصلی",
                            icon = Icons.Rounded.Science,
                            iconContainerColor = cs.tertiaryContainer,
                            iconContentColor = cs.onTertiaryContainer,
                            checked = state.settings.isDemoMode,
                            onCheckedChange = { viewModel.onIntent(SettingsIntent.SetDemoMode(it)) },
                        )
                        SegmentedActionRow(
                            title = "دستیار هوش مصنوعی \u2066(BYOK)\u2069",
                            subtitle = if (state.hasAiKey) {
                                "${state.aiConfig.provider.labelFa} متصل"
                            } else {
                                "اتصال کلید شخصی Gemini یا OpenAI"
                            },
                            icon = Icons.Rounded.AutoAwesome,
                            iconContainerColor = cs.primaryContainer,
                            iconContentColor = cs.onPrimaryContainer,
                            onClick = { showAiSettingsSheet = true },
                        )
                        PermissionSegmentRow(
                            title = "دسترسی آمار استفاده",
                            description = "برای سنجش حواس‌پرتی در تحلیل‌ها",
                            icon = Icons.Rounded.QueryStats,
                            granted = usageGranted,
                            onOpenSettings = { openSystemSettings { tracker.openUsageAccessSettings() } },
                        )

                        if (state.enablePrivateSync) {
                            SegmentedBlock {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 16.dp, vertical = 14.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        ArtBadge(
                                            icon = if (state.isLoggedIn) Icons.Rounded.CloudDone else Icons.Rounded.CloudOff,
                                            containerColor = if (state.isLoggedIn) cs.secondaryContainer else cs.surfaceContainerHighest,
                                            contentColor = if (state.isLoggedIn) cs.onSecondaryContainer else cs.onSurfaceVariant,
                                        )
                                        Column {
                                            Text(
                                                text = "وضعیت اتصال ابری",
                                                style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                                            )
                                            Text(
                                                text = if (state.isLoggedIn) {
                                                    "متصل · نسخه داده ${state.settings.lastSyncRev.toPersianDigits()}"
                                                } else {
                                                    "برای پشتیبان‌گیری خودکار وارد شو"
                                                },
                                                style = MaterialTheme.typography.bodySmall,
                                                color = cs.onSurfaceVariant,
                                            )
                                        }
                                    }
                                    StatusPill(
                                        label = if (state.isLoggedIn) "متصل" else "آفلاین",
                                        dotColor = if (state.isLoggedIn) cs.primary else cs.outline,
                                        pulsing = false,
                                        accessibilityLabel = if (state.isLoggedIn) "متصل به کلودفلر" else "متصل نیست",
                                        enabled = state.isLoggedIn,
                                        onClick = { viewModel.onIntent(SettingsIntent.SyncNow) },
                                    )
                                }
                            }
                            SegmentedBlock {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 16.dp, vertical = 14.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    OutlinedTextField(
                                        value = url,
                                        onValueChange = { url = it },
                                        label = { Text("آدرس Worker") },
                                        singleLine = true,
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri, imeAction = ImeAction.Next),
                                        modifier = Modifier.fillMaxWidth(),
                                    )
                                    OutlinedTextField(
                                        value = password,
                                        onValueChange = { password = it },
                                        label = { Text("رمز عبور") },
                                        visualTransformation = if (reveal) VisualTransformation.None else PasswordVisualTransformation(),
                                        singleLine = true,
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
                                        keyboardActions = KeyboardActions(onDone = { viewModel.onIntent(SettingsIntent.Login(url, password)) }),
                                        trailingIcon = {
                                            IconButton(onClick = { reveal = !reveal }) {
                                                Icon(
                                                    if (reveal) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                                                    contentDescription = if (reveal) "پنهان کردن رمز" else "نمایش رمز",
                                                )
                                            }
                                        },
                                        modifier = Modifier.fillMaxWidth(),
                                    )
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        modifier = Modifier.fillMaxWidth(),
                                    ) {
                                        Button(
                                            onClick = { viewModel.onIntent(SettingsIntent.Login(url, password)) },
                                            modifier = Modifier.weight(1f),
                                        ) {
                                            Text("ورود و اتصال")
                                        }
                                        if (state.isLoggedIn) {
                                            OutlinedButton(
                                                onClick = { viewModel.onIntent(SettingsIntent.SyncNow) },
                                                modifier = Modifier.weight(1f),
                                            ) {
                                                Icon(Icons.Rounded.Sync, contentDescription = null, modifier = Modifier.size(18.dp))
                                                Spacer(Modifier.width(6.dp))
                                                Text("همگام‌سازی")
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // 7. راهنما و دربارهٔ بجنب
            item(key = SettingsGroupId.HELP.key) {
                SettingsAccordionSection(
                    group = SettingsGroupId.HELP,
                    subtitle = "راهنمای بخش‌ها، خوشامدگویی و به‌روزرسانی · \u2066${BuildConfig.VERSION_NAME}\u2069",
                    icon = Icons.AutoMirrored.Rounded.HelpOutline,
                    iconContainerColor = cs.primaryContainer,
                    iconContentColor = cs.onPrimaryContainer,
                    expanded = expandedGroupKey == SettingsGroupId.HELP.key,
                    onToggle = { toggleGroup(SettingsGroupId.HELP, 7) },
                ) {
                    SegmentedGroup(title = null) {
                        SegmentedActionRow(
                            title = "راهنمای بخش‌ها",
                            subtitle = "یک بخش رو انتخاب کن تا با هم مرورش کنیم.",
                            icon = Icons.Rounded.AutoAwesome,
                            iconContainerColor = cs.primaryContainer,
                            iconContentColor = cs.onPrimaryContainer,
                            onClick = { showTourPicker = true },
                        )
                        SegmentedSwitchRow(
                            title = "راهنمای خودکار بخش‌ها",
                            subtitle = "در اولین بازدید از هر بخش، راهنمای کوتاه نمایش داده می‌شه",
                            icon = Icons.Rounded.AutoAwesome,
                            iconContainerColor = cs.secondaryContainer,
                            iconContentColor = cs.onSecondaryContainer,
                            checked = state.settings.tourAutoEnabled,
                            onCheckedChange = { viewModel.onIntent(SettingsIntent.SetTourAutoEnabled(it)) },
                        )
                        SegmentedActionRow(
                            title = "دیدن دوباره خوشامدگویی و راه‌اندازی",
                            subtitle = "مرور سریع معرفی و انتخاب ظاهر اولیه برنامه",
                            icon = Icons.Rounded.AutoAwesome,
                            iconContainerColor = cs.primaryContainer,
                            iconContentColor = cs.onPrimaryContainer,
                            onClick = { showOnboardingReplay = true },
                        )
                        SegmentedActionRow(
                            title = "توسعه‌دهنده",
                            subtitle = "ساخته‌شده توسط ${"parsinat0r".bidiIsolate()} در ${"GitHub".bidiIsolate()}",
                            icon = Icons.Rounded.Code,
                            iconContainerColor = cs.primaryContainer,
                            iconContentColor = cs.onPrimaryContainer,
                            onClick = { openExternalUrl("https://github.com/parsinat0r") },
                        )
                        SegmentedActionRow(
                            title = "حمایت از توسعه‌دهنده",
                            subtitle = "اگر بجنب به دردت می‌خوره، می‌تونی ازش حمایت کنی.",
                            icon = Icons.Rounded.Favorite,
                            iconContainerColor = cs.secondaryContainer,
                            iconContentColor = cs.onSecondaryContainer,
                            onClick = { openExternalUrl("https://donito.me/parsinator") },
                        )
                        SegmentedBlock {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 16.dp, vertical = 14.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        ArtBadge(
                                            icon = Icons.Rounded.SystemUpdate,
                                            containerColor = if (state.availableUpdate != null) cs.primaryContainer else cs.surfaceContainerHighest,
                                            contentColor = if (state.availableUpdate != null) cs.onPrimaryContainer else cs.onSurfaceVariant,
                                        )
                                        Column {
                                            Text(
                                                text = "نسخه فعلی",
                                                style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                                            )
                                            Text(
                                                text = "\u2066${BuildConfig.VERSION_NAME}\u2069",
                                                style = MaterialTheme.typography.bodyMedium,
                                                maxLines = 1,
                                            )
                                            Text(
                                                text = state.updateStatusText ?: "بررسی خودکار از GitHub Releases",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = cs.onSurfaceVariant,
                                            )
                                        }
                                    }
                                    OutlinedButton(
                                        onClick = { viewModel.onIntent(SettingsIntent.CheckForUpdate) },
                                        enabled = !state.isCheckingUpdate && !state.isDownloadingUpdate,
                                    ) {
                                        Text(if (state.isCheckingUpdate) "در حال بررسی..." else "بررسی")
                                    }
                                }

                                state.availableUpdate?.let { upd ->
                                    Surface(
                                        shape = BejonbShapes.Chip,
                                        color = cs.primaryContainer.copy(alpha = 0.45f),
                                        modifier = Modifier.fillMaxWidth(),
                                    ) {
                                        Column(
                                            modifier = Modifier.padding(12.dp),
                                            verticalArrangement = Arrangement.spacedBy(8.dp),
                                        ) {
                                            Text(
                                                text = "نسخه جدید ${upd.versionTag.bidiIsolate()} آماده دانلود است",
                                                style = MaterialTheme.typography.titleSmall,
                                                fontWeight = FontWeight.Bold,
                                                color = cs.onPrimaryContainer,
                                            )
                                            if (upd.releaseNotes.isNotBlank()) {
                                                Text(
                                                    text = upd.releaseNotes.take(240),
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = cs.onSurfaceVariant,
                                                )
                                            }
                                            if (state.isDownloadingUpdate) {
                                                LinearProgressIndicator(
                                                    progress = { state.downloadProgress },
                                                    modifier = Modifier.fillMaxWidth(),
                                                )
                                                Text(
                                                    text = "${(state.downloadProgress * 100).toInt().toPersianDigits()}٪ دانلود شده",
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = cs.onSurfaceVariant,
                                                )
                                            } else {
                                                Button(
                                                    onClick = { viewModel.onIntent(SettingsIntent.DownloadAndInstallUpdate) },
                                                    modifier = Modifier.fillMaxWidth(),
                                                    shape = CircleShape,
                                                ) {
                                                    Text("دانلود و نصب مستقیم")
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showCalendarSyncSheet) {
        CalendarSyncSheet(
            syncEnabled = state.settings.calendarSyncEnabled,
            hasReadPermission = state.hasCalendarReadPermission,
            calendars = state.deviceCalendars,
            selectedCalendarIds = state.settings.selectedCalendarIds,
            onToggleSync = { viewModel.onIntent(SettingsIntent.ToggleCalendarSync(it)) },
            onToggleCalendarId = { viewModel.onIntent(SettingsIntent.ToggleSelectedCalendarId(it)) },
            onRefreshCalendars = { viewModel.onIntent(SettingsIntent.RefreshCalendars) },
            onDismiss = { showCalendarSyncSheet = false },
        )
    }

    if (showAiSettingsSheet) {
        AiSettingsSheet(
            currentConfig = state.aiConfig,
            hasSavedKey = state.hasAiKey,
            isTesting = state.isTestingAi,
            onSave = { cfg, key -> viewModel.onIntent(SettingsIntent.SaveAiConfig(cfg, key)) },
            onTestConnection = { cfg, key -> viewModel.onIntent(SettingsIntent.TestAiConnection(cfg, key)) },
            onClearKey = { viewModel.onIntent(SettingsIntent.ClearAiKey) },
            onDismiss = { showAiSettingsSheet = false },
        )
    }

    if (showReminderTimePicker) {
        BejonbTimePickerDialog(
            initialHour = state.settings.reminderHour,
            initialMinute = state.settings.reminderMinute,
            title = "ساعت یادآور روزانه",
            onDismiss = { showReminderTimePicker = false },
            onConfirm = { h, m -> viewModel.onIntent(SettingsIntent.SetReminderTime(h, m)) },
        )
    }

    if (showTourPicker) {
        com.bejonb.feature.common.TourPickerSheet(
            reviewBoxEnabled = state.settings.reviewBoxEnabled,
            progressByKey = state.tourProgress,
            onSelectSection = { section ->
                showTourPicker = false
                activeTourSection = section
            },
            onDismiss = { showTourPicker = false },
        )
    }

    activeTourSection?.let { section ->
        val saved = state.tourProgress[section.key]
        val resumeStep = if (saved?.first == com.bejonb.feature.common.TourStatus.IN_PROGRESS.name) {
            saved.second
        } else {
            null
        }
        com.bejonb.feature.common.SectionTourSheet(
            section = section,
            initialStepId = resumeStep,
            onStepShown = { sec, stepId ->
                viewModel.onIntent(
                    SettingsIntent.UpdateTourProgress(
                        sectionKey = sec.key,
                        status = com.bejonb.feature.common.TourStatus.IN_PROGRESS.name,
                        lastStepId = stepId,
                    ),
                )
            },
            onDisableAutoTours = { viewModel.onIntent(SettingsIntent.SetTourAutoEnabled(false)) },
            onComplete = { sec ->
                viewModel.onIntent(
                    SettingsIntent.UpdateTourProgress(
                        sectionKey = sec.key,
                        status = com.bejonb.feature.common.TourStatus.COMPLETED.name,
                        lastStepId = null,
                    ),
                )
                activeTourSection = null
            },
            onSkip = { sec, lastStepId ->
                viewModel.onIntent(
                    SettingsIntent.UpdateTourProgress(
                        sectionKey = sec.key,
                        status = com.bejonb.feature.common.TourStatus.SKIPPED.name,
                        lastStepId = lastStepId,
                    ),
                )
                activeTourSection = null
            },
        )
    }

    if (showOnboardingReplay) {
        com.bejonb.feature.common.WelcomeOnboardingSheet(
            settings = state.settings,
            onSetDarkMode = { viewModel.onIntent(SettingsIntent.SetDarkMode(it)) },
            onSetAccentPreset = { viewModel.onIntent(SettingsIntent.SetAccentPreset(it)) },
            onSetReviewBoxEnabled = { viewModel.onIntent(SettingsIntent.SetReviewBoxEnabled(it)) },
            onSetCalendarSyncEnabled = { viewModel.onIntent(SettingsIntent.ToggleCalendarSync(it)) },
            onStartEmpty = { showOnboardingReplay = false },
            onCreateFirstTask = {
                showOnboardingReplay = false
                onBack()
            },
            onActivateDemo = {
                viewModel.onIntent(SettingsIntent.SetDemoMode(true))
                showOnboardingReplay = false
            },
            onDismiss = { showOnboardingReplay = false },
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AccentPresetPickerRow(
    selectedId: String,
    isDark: Boolean,
    dynamicColorActive: Boolean,
    onSelectPreset: (String) -> Unit,
) {
    val cs = MaterialTheme.colorScheme
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            ArtBadge(
                icon = Icons.Rounded.Palette,
                containerColor = cs.primaryContainer,
                contentColor = cs.onPrimaryContainer,
            )
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "پالت رنگی بجنب",
                    style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                )
                val activePreset = BejonbAccentPresets.firstOrNull { it.id == selectedId } ?: BejonbAccentPresets.first()
                Text(
                    text = if (dynamicColorActive) {
                        "رنگ پویا فعال است (برای پالت سفارشی خاموشش کن)"
                    } else {
                        "پالت فعلی: ${activePreset.labelFa}"
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = cs.onSurfaceVariant,
                )
            }
        }

        FlowRow(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            BejonbAccentPresets.forEach { preset ->
                AccentSwatchChip(
                    preset = preset,
                    isDark = isDark,
                    selected = !dynamicColorActive && preset.id == selectedId,
                    enabled = !dynamicColorActive,
                    onClick = { onSelectPreset(preset.id) },
                )
            }
        }
    }
}

@Composable
private fun AccentSwatchChip(
    preset: BejonbAccentPreset,
    isDark: Boolean,
    selected: Boolean,
    enabled: Boolean,
    onClick: () -> Unit,
) {
    val cs = MaterialTheme.colorScheme
    val view = LocalView.current
    val swatch = if (isDark) preset.swatchDark else preset.swatchLight
    val chipBg by animateColorAsState(
        targetValue = if (selected) cs.primaryContainer else cs.surfaceContainer,
        label = "swatch-bg",
    )
    val scale by animateFloatAsState(
        targetValue = if (selected) 1.04f else 1f,
        animationSpec = MaterialTheme.motionScheme.fastSpatialSpec(),
        label = "swatch-scale",
    )

    Row(
        modifier = Modifier
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
                alpha = if (enabled) 1f else 0.45f
            }
            .clip(CircleShape)
            .background(chipBg)
            .border(
                width = if (selected) 1.5.dp else 0.5.dp,
                color = if (selected) cs.primary else cs.outlineVariant.copy(alpha = 0.5f),
                shape = CircleShape,
            )
            .clickable(enabled = enabled, role = Role.RadioButton) {
                BejonbHaptics.tap(view)
                onClick()
            }
            .semantics {
                this.selected = selected
                contentDescription = preset.labelFa
            }
            .padding(start = 6.dp, end = 12.dp, top = 6.dp, bottom = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Box(
            modifier = Modifier
                .size(22.dp)
                .clip(CircleShape)
                .background(swatch),
            contentAlignment = Alignment.Center,
        ) {
            androidx.compose.animation.AnimatedVisibility(visible = selected) {
                Icon(
                    imageVector = Icons.Rounded.Check,
                    contentDescription = null,
                    tint = swatch.contrastInk(),
                    modifier = Modifier.size(14.dp),
                )
            }
        }
        Text(
            text = preset.labelFa,
            style = MaterialTheme.typography.labelLarge,
            color = if (selected) cs.onPrimaryContainer else cs.onSurface,
        )
    }
}

@Composable
private fun PermissionSegmentRow(
    title: String,
    description: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    granted: Boolean,
    onOpenSettings: () -> Unit,
) {
    val cs = MaterialTheme.colorScheme
    SegmentedActionRow(
        title = title,
        subtitle = description,
        icon = icon,
        iconContainerColor = if (granted) cs.secondaryContainer else cs.errorContainer,
        iconContentColor = if (granted) cs.onSecondaryContainer else cs.onErrorContainer,
        onClick = onOpenSettings,
        trailing = {
            val tint = if (granted) cs.primary else cs.error
            Surface(
                shape = CircleShape,
                color = if (granted) cs.secondaryContainer.copy(alpha = 0.7f) else cs.errorContainer,
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        if (granted) Icons.Rounded.CheckCircle else Icons.Rounded.ErrorOutline,
                        contentDescription = null,
                        tint = tint,
                        modifier = Modifier.size(15.dp),
                    )
                    Text(
                        text = if (granted) "فعال" else "فعال‌سازی",
                        style = MaterialTheme.typography.labelMedium,
                        color = tint,
                    )
                }
            }
        },
    )
}
