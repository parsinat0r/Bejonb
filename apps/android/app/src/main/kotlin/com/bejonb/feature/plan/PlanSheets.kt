package com.bejonb.feature.plan

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ShowChart
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckBox
import androidx.compose.material.icons.rounded.CheckBoxOutlineBlank
import androidx.compose.material.icons.rounded.Checklist
import androidx.compose.material.icons.rounded.ChevronLeft
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.bejonb.data.sync.BatchMoveRequest
import com.bejonb.domain.date.JalaliCalendar
import com.bejonb.domain.engine.PlanTimeframe
import com.bejonb.domain.engine.RecurrenceEditScope
import com.bejonb.domain.engine.ResolvedStudyOccurrence
import com.bejonb.domain.engine.TriageCandidate
import com.bejonb.domain.engine.TriageReason
import com.bejonb.domain.model.GoalEvent
import com.bejonb.domain.model.Subject
import com.bejonb.domain.text.bidiIsolate
import com.bejonb.domain.text.toPersianDigits
import com.bejonb.domain.text.toPersianDuration
import com.bejonb.ui.designsystem.BejonbShapes
import com.bejonb.ui.designsystem.segmentedItemShape
import com.bejonb.ui.designsystem.tabular
import java.time.LocalDate
import kotlin.math.roundToInt

/**
 * Secondary Planner controls sheet (`نمای برنامه`, mirroring Web PlanViews.svelte / C10).
 * Keeps the primary Planner toolbar calm with only Today / Upcoming / Inbox.
 */
@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun PlanViewsSheet(
    viewMode: PlanViewMode,
    timeframe: PlanTimeframe,
    subjects: List<Subject>,
    selectedSubjectId: String?,
    goalsCount: Int,
    reviewBoxEnabled: Boolean,
    onSelectMode: (PlanViewMode) -> Unit,
    onSelectTimeframe: (PlanTimeframe) -> Unit,
    onSelectSubject: (String?) -> Unit,
    onAddSubject: () -> Unit,
    onOpenLogbook: () -> Unit,
    onPickDate: () -> Unit,
    onOpenBurnup: () -> Unit,
    onOpenGoals: () -> Unit,
    onDismiss: () -> Unit,
) {
    val cs = MaterialTheme.colorScheme
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val availableModes = remember(reviewBoxEnabled) {
        buildList {
            add(PlanViewMode.LIST to "فهرست")
            add(PlanViewMode.CALENDAR to "ماه")
            add(PlanViewMode.KANBAN to "برد")
            if (reviewBoxEnabled) add(PlanViewMode.REVIEW to "مرور")
        }
    }
    val frames = remember {
        listOf(
            PlanTimeframe.TODAY to "روز",
            PlanTimeframe.WEEK to "هفته",
            PlanTimeframe.MONTH to "ماه",
            PlanTimeframe.ALL_AND_INBOX to "همه",
        )
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = cs.surfaceContainerLow,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text(
                text = "نمای برنامه",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.semantics { heading() },
            )

            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    text = "نوع نمایش",
                    style = MaterialTheme.typography.labelLarge,
                    color = cs.onSurfaceVariant,
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    availableModes.forEach { (mode, label) ->
                        val isSelected = viewMode == mode
                        Surface(
                            onClick = {
                                onSelectMode(mode)
                                onDismiss()
                            },
                            shape = CircleShape,
                            color = if (isSelected) cs.primaryContainer else cs.surfaceContainerHigh,
                            border = if (isSelected) null else BorderStroke(1.dp, cs.outlineVariant.copy(alpha = 0.55f)),
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 48.dp)
                                .semantics { selected = isSelected },
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 8.dp),
                                horizontalArrangement = Arrangement.Center,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    text = label,
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                    color = if (isSelected) cs.onPrimaryContainer else cs.onSurface,
                                    maxLines = 1,
                                )
                            }
                        }
                    }
                }
            }

            if (viewMode != PlanViewMode.CALENDAR && viewMode != PlanViewMode.REVIEW) {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "بازه زمانی",
                        style = MaterialTheme.typography.labelLarge,
                        color = cs.onSurfaceVariant,
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        frames.forEach { (frame, label) ->
                            val isSelected = timeframe == frame
                            Surface(
                                onClick = {
                                    onSelectTimeframe(frame)
                                    onDismiss()
                                },
                                shape = CircleShape,
                                color = if (isSelected) cs.primaryContainer else cs.surfaceContainerHigh,
                                border = if (isSelected) null else BorderStroke(1.dp, cs.outlineVariant.copy(alpha = 0.55f)),
                                modifier = Modifier
                                    .weight(1f)
                                    .heightIn(min = 48.dp)
                                    .semantics { selected = isSelected },
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 8.dp),
                                    horizontalArrangement = Arrangement.Center,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        text = label,
                                        style = MaterialTheme.typography.labelLarge,
                                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                        color = if (isSelected) cs.onPrimaryContainer else cs.onSurface,
                                        maxLines = 1,
                                    )
                                }
                            }
                        }
                    }
                }
            }

            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    text = "گروه",
                    style = MaterialTheme.typography.labelLarge,
                    color = cs.onSurfaceVariant,
                )
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    FilterChip(
                        selected = selectedSubjectId == null,
                        onClick = {
                            onSelectSubject(null)
                            onDismiss()
                        },
                        label = { Text("همه گروه‌ها") },
                        modifier = Modifier.heightIn(min = 48.dp),
                    )
                    subjects.forEach { subject ->
                        FilterChip(
                            selected = selectedSubjectId == subject.id,
                            onClick = {
                                onSelectSubject(if (selectedSubjectId == subject.id) null else subject.id)
                                onDismiss()
                            },
                            label = { Text(subject.name.bidiIsolate(), maxLines = 1, overflow = TextOverflow.Ellipsis) },
                            modifier = Modifier.heightIn(min = 48.dp),
                        )
                    }
                    FilterChip(
                        selected = false,
                        onClick = {
                            onDismiss()
                            onAddSubject()
                        },
                        leadingIcon = { Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp)) },
                        label = { Text("گروه جدید") },
                        modifier = Modifier.heightIn(min = 48.dp),
                    )
                }
            }

            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                val actions = listOf(
                    Triple("انجام‌شده‌ها", Icons.Rounded.History) {
                        onDismiss()
                        onOpenLogbook()
                    },
                    Triple("رفتن به تاریخ", Icons.Rounded.CalendarMonth) {
                        onDismiss()
                        onPickDate()
                    },
                    Triple("پیشرفت تجمعی", Icons.AutoMirrored.Rounded.ShowChart) {
                        onDismiss()
                        onOpenBurnup()
                    },
                    Triple(
                        if (goalsCount > 0) "هدف‌ها (${goalsCount.toPersianDigits()})" else "هدف‌ها",
                        Icons.Rounded.Flag,
                    ) {
                        onDismiss()
                        onOpenGoals()
                    },
                )
                actions.forEachIndexed { idx, (label, icon, action) ->
                    Surface(
                        onClick = action,
                        shape = segmentedItemShape(idx, actions.size, outer = 20.dp, inner = 6.dp),
                        color = cs.surfaceContainerHigh,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = 52.dp)
                                .padding(horizontal = 16.dp, vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                Icon(icon, contentDescription = null, tint = cs.primary, modifier = Modifier.size(20.dp))
                                Text(label, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium)
                            }
                            Icon(Icons.Rounded.ChevronLeft, contentDescription = null, tint = cs.onSurfaceVariant)
                        }
                    }
                }
            }
            Spacer(Modifier.height(8.dp))
        }
    }
}

/**
 * Daily capacity editor supporting 0..1440 (or higher imported values) and reset to default (null).
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PlanDayCapSheet(
    date: LocalDate,
    initialCapMinutes: Int,
    onSave: (Int?) -> Unit,
    onDismiss: () -> Unit,
) {
    val cs = MaterialTheme.colorScheme
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val maxCap = remember(initialCapMinutes) { maxOf(CAP_MAX_MINUTES, initialCapMinutes) }
    var textValue by remember(date, initialCapMinutes) { mutableStateOf(initialCapMinutes.toString()) }
    val parsed = textValue.toIntOrNull()
    val valid = parsed != null && parsed in 0..maxCap
    val dayLong = remember(date) { JalaliCalendar.fromLocalDate(date).formatLongPersian() }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = cs.surfaceContainerLow,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    text = "ظرفیت روز",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.semantics { heading() },
                )
                Text(
                    text = dayLong,
                    style = MaterialTheme.typography.bodyMedium,
                    color = cs.onSurfaceVariant,
                )
            }

            if (valid) {
                Text(
                    text = if (parsed == 0) "ظرفیت صفر (تعطیل)" else parsed.toPersianDuration(),
                    style = MaterialTheme.typography.titleMedium.tabular,
                    color = if (parsed == 0) cs.error else cs.primary,
                    fontWeight = FontWeight.SemiBold,
                )
            }

            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                OutlinedTextField(
                    value = textValue,
                    onValueChange = { raw ->
                        if (raw.all { it.isDigit() } && raw.length <= 5) {
                            textValue = raw
                        }
                    },
                    label = { Text("ظرفیت به دقیقه") },
                    singleLine = true,
                    isError = !valid,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth(),
                )
                Slider(
                    value = (parsed ?: initialCapMinutes).coerceIn(0, maxCap).toFloat(),
                    onValueChange = { v -> textValue = v.roundToInt().toString() },
                    valueRange = 0f..maxCap.toFloat(),
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            if (!valid) {
                Text(
                    text = "ظرفیت باید عدد صحیح بین ۰ تا ${maxCap.toPersianDigits()} باشه.",
                    style = MaterialTheme.typography.bodySmall,
                    color = cs.error,
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                OutlinedButton(
                    onClick = {
                        onSave(null)
                        onDismiss()
                    },
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 48.dp),
                ) {
                    Text("ظرفیت پیش‌فرض", maxLines = 1)
                }
                Button(
                    onClick = {
                        if (valid) {
                            onSave(parsed)
                            onDismiss()
                        }
                    },
                    enabled = valid,
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 48.dp),
                ) {
                    Text("ذخیره", maxLines = 1)
                }
            }
            Spacer(Modifier.height(6.dp))
        }
    }
}

/**
 * Calm opt-in overdue & capacity triage sheet mirroring Web BacklogSheet.svelte (C12).
 * Every checkbox starts CLEAR so opening/cancelling performs zero writes.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PlanOverdueTriageSheet(
    candidates: List<TriageCandidate>,
    onApply: (List<BatchMoveRequest>) -> Unit,
    onDismiss: () -> Unit,
) {
    val cs = MaterialTheme.colorScheme
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val movable = remember(candidates) { candidates.filter { it.suggestedDate != null } }
    val unmovable = remember(candidates) { candidates.filter { it.suggestedDate == null } }
    var chosenIds by remember(candidates) { mutableStateOf(emptySet<String>()) }
    val picked = remember(movable, chosenIds) { movable.filter { it.occurrence.item.id in chosenIds } }
    val pickedMinutes = remember(picked) { picked.sumOf { it.occurrence.item.estimatedMinutes.coerceAtLeast(0) } }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = cs.surfaceContainerLow,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = "برای چه روزی بذاریم؟",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.semantics { heading() },
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "پیشنهادها برای همهٔ گروه‌هاست.",
                    style = MaterialTheme.typography.bodySmall,
                    color = cs.onSurfaceVariant,
                    modifier = Modifier.weight(1f),
                )
                if (movable.size > 1) {
                    val allPicked = picked.size == movable.size
                    TextButton(
                        onClick = {
                            chosenIds = if (allPicked) emptySet() else movable.map { it.occurrence.item.id }.toSet()
                        },
                        modifier = Modifier.heightIn(min = 48.dp),
                    ) {
                        Text(if (allPicked) "لغو همه" else "انتخاب همه")
                    }
                }
            }

            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f, fill = false)
                    .heightIn(max = 380.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
                contentPadding = PaddingValues(vertical = 2.dp),
            ) {
                if (movable.isNotEmpty()) {
                    item(key = "hdr-movable") {
                        Text(
                            text = "قابل انتقال (${movable.size.toPersianDigits()})",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(top = 4.dp),
                        )
                    }
                    items(movable, key = { "mov-${it.occurrence.item.id}" }) { candidate ->
                        val item = candidate.occurrence.item
                        val checked = item.id in chosenIds
                        val reasonLabel = if (candidate.reason == TriageReason.OVERDUE) "عقب‌افتاده" else "بیش از ظرفیت"
                        val fromFa = runCatching {
                            JalaliCalendar.formatShort(LocalDate.parse(candidate.occurrence.occurrenceDate))
                        }.getOrDefault(candidate.occurrence.occurrenceDate)
                        val toFa = candidate.suggestedDate?.let { JalaliCalendar.formatShort(it) }.orEmpty()

                        Surface(
                            onClick = {
                                chosenIds = if (checked) chosenIds - item.id else chosenIds + item.id
                            },
                            shape = BejonbShapes.Control,
                            color = if (checked) cs.primaryContainer.copy(alpha = 0.45f) else cs.surfaceContainer,
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 8.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Checkbox(
                                    checked = checked,
                                    onCheckedChange = { isChecked ->
                                        chosenIds = if (isChecked) chosenIds + item.id else chosenIds - item.id
                                    },
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = "${item.title.bidiIsolate()} · $reasonLabel",
                                        style = MaterialTheme.typography.bodyMedium,
                                        fontWeight = FontWeight.Medium,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    Text(
                                        text = "انتقال از $fromFa به $toFa · ${item.estimatedMinutes.toPersianDuration()}",
                                        style = MaterialTheme.typography.bodySmall.tabular,
                                        color = cs.onSurfaceVariant,
                                    )
                                }
                            }
                        }
                    }
                }

                if (unmovable.isNotEmpty()) {
                    item(key = "hdr-unmovable") {
                        Text(
                            text = "در ۷ روز آینده جا نمی‌شه (${unmovable.size.toPersianDigits()})",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(top = 8.dp),
                        )
                    }
                    items(unmovable, key = { "unm-${it.occurrence.item.id}" }) { candidate ->
                        val item = candidate.occurrence.item
                        val reasonLabel = if (candidate.reason == TriageReason.OVERDUE) "عقب‌افتاده" else "بیش از ظرفیت"
                        Surface(
                            shape = BejonbShapes.Control,
                            color = cs.surfaceContainerHigh.copy(alpha = 0.6f),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Column(
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                                verticalArrangement = Arrangement.spacedBy(2.dp),
                            ) {
                                Text(
                                    text = "${item.title.bidiIsolate()} · $reasonLabel",
                                    style = MaterialTheme.typography.bodyMedium,
                                    fontWeight = FontWeight.Medium,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                Text(
                                    text = "تا هفت روز آینده جا پیدا نشد.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = cs.onSurfaceVariant,
                                )
                            }
                        }
                    }
                }
            }

            Text(
                text = "${picked.size.toPersianDigits()} وظیفه · ${pickedMinutes.toPersianDuration()}",
                style = MaterialTheme.typography.labelMedium.tabular,
                color = cs.onSurfaceVariant,
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                OutlinedButton(
                    onClick = onDismiss,
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 48.dp),
                ) {
                    Text("بعداً", maxLines = 1)
                }
                Button(
                    onClick = {
                        if (picked.isNotEmpty()) {
                            onApply(
                                picked.map { c ->
                                    BatchMoveRequest(
                                        itemId = c.occurrence.item.id,
                                        fromDate = c.occurrence.occurrenceDate,
                                        toDate = c.suggestedDate!!.toString(),
                                        scope = if (c.occurrence.item.isRecurring) RecurrenceEditScope.THIS_ONLY else RecurrenceEditScope.ALL,
                                    )
                                },
                            )
                            onDismiss()
                        }
                    },
                    enabled = picked.isNotEmpty(),
                    modifier = Modifier
                        .weight(1.4f)
                        .heightIn(min = 48.dp),
                ) {
                    Text("انتقال ${picked.size.toPersianDigits()} وظیفه", maxLines = 1)
                }
            }
            Spacer(Modifier.height(6.dp))
        }
    }
}

/**
 * Confirmation preview sheet for multi-select batch moves with collision check and
 * optional recurring scope selection (C12).
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PlanBatchMoveConfirmSheet(
    selectedRows: List<ResolvedStudyOccurrence>,
    targetDate: LocalDate,
    allowedScopes: List<RecurrenceEditScope>,
    onChangeDate: () -> Unit,
    onApply: (RecurrenceEditScope) -> Unit,
    onDismiss: () -> Unit,
) {
    val cs = MaterialTheme.colorScheme
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val targetIso = targetDate.toString()
    val hasSeries = remember(selectedRows) { selectedRows.any { it.item.isRecurring } }
    val hasCollision = remember(selectedRows, targetIso) {
        selectedRows.any { it.occurrenceDate == targetIso }
    }
    val totalMinutes = remember(selectedRows) {
        selectedRows.sumOf { it.item.estimatedMinutes.coerceAtLeast(0) }
    }
    var showScopeDialog by remember { mutableStateOf(false) }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = cs.surfaceContainerLow,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = "انتقال گروهی",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.semantics { heading() },
            )
            Text(
                text = "${selectedRows.size.toPersianDigits()} وظیفه · ${totalMinutes.toPersianDuration()}",
                style = MaterialTheme.typography.bodyMedium.tabular,
                color = cs.onSurfaceVariant,
            )
            Text(
                text = "به ${JalaliCalendar.formatShort(targetDate)}",
                style = MaterialTheme.typography.titleMedium,
                color = cs.primary,
                fontWeight = FontWeight.SemiBold,
            )

            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f, fill = false)
                    .heightIn(max = 260.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                items(selectedRows, key = { "${it.item.id}|${it.occurrenceDate}" }) { row ->
                    val srcLabel = if (row.occurrenceDate.isBlank()) {
                        "صندوق ورودی"
                    } else {
                        runCatching { JalaliCalendar.formatShort(LocalDate.parse(row.occurrenceDate)) }
                            .getOrDefault(row.occurrenceDate)
                    }
                    Surface(
                        shape = BejonbShapes.Chip,
                        color = cs.surfaceContainer,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(
                            text = "${row.item.title.bidiIsolate()} · $srcLabel",
                            style = MaterialTheme.typography.bodyMedium,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                        )
                    }
                }
            }

            if (hasCollision) {
                Text(
                    text = "تاریخ مقصد باید با تاریخ وظایف انتخاب‌شده فرق داشته باشد.",
                    style = MaterialTheme.typography.bodySmall,
                    color = cs.error,
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                OutlinedButton(
                    onClick = onChangeDate,
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 48.dp),
                ) {
                    Text("تغییر تاریخ", maxLines = 1)
                }
                Button(
                    onClick = {
                        if (hasSeries) {
                            showScopeDialog = true
                        } else {
                            onApply(RecurrenceEditScope.ALL)
                        }
                    },
                    enabled = !hasCollision && selectedRows.isNotEmpty() && (!hasSeries || allowedScopes.isNotEmpty()),
                    modifier = Modifier
                        .weight(1.3f)
                        .heightIn(min = 48.dp),
                ) {
                    Text("اعمال انتقال", maxLines = 1)
                }
            }
            Spacer(Modifier.height(6.dp))
        }
    }

    if (showScopeDialog) {
        AlertDialog(
            onDismissRequest = { showScopeDialog = false },
            title = { Text("این جابه‌جایی روی کدوم مورد اعمال بشه؟") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    val options = listOf(
                        RecurrenceEditScope.THIS_ONLY to "فقط همین یک بار",
                        RecurrenceEditScope.THIS_AND_FUTURE to "این بار و بعدی‌ها",
                        RecurrenceEditScope.ALL to "همه‌ی موارد",
                    ).filter { it.first in allowedScopes }
                    options.forEach { (scope, label) ->
                        Surface(
                            onClick = {
                                showScopeDialog = false
                                onApply(scope)
                            },
                            shape = BejonbShapes.Chip,
                            color = cs.surfaceContainerHigh,
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text(
                                text = label,
                                style = MaterialTheme.typography.titleSmall,
                                color = cs.primary,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                            )
                        }
                    }
                }
            },
            confirmButton = {},
            dismissButton = {
                TextButton(onClick = { showScopeDialog = false }) { Text("انصراف") }
            },
        )
    }
}

/**
 * Row details sheet opened by left swipe, row tap, or ellipsis (matching Today's details sheet
 * and Web TaskDetails.svelte / C06, C11).
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PlanTaskDetailsSheet(
    occurrence: ResolvedStudyOccurrence,
    today: LocalDate,
    onStartPomodoro: () -> Unit,
    onEdit: () -> Unit,
    onMoveNextDay: (() -> Unit)?,
    onReschedule: () -> Unit,
    onSelectForBatch: () -> Unit,
    onDismiss: () -> Unit,
) {
    val cs = MaterialTheme.colorScheme
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val occDate = remember(occurrence.occurrenceDate) {
        occurrence.occurrenceDate.takeIf { it.isNotBlank() }?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
    }
    val dateText = occDate?.let { JalaliCalendar.formatShort(it) } ?: "صندوق"
    val nextDayLabel = if (occDate == today) "فردا" else "روز بعد"

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = cs.surfaceContainerLow,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = occurrence.item.title.bidiIsolate(),
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
            )
            Text(
                text = "${occurrence.subject?.name ?: "عمومی"} · ${occurrence.item.estimatedMinutes.toPersianDuration()} · $dateText",
                style = MaterialTheme.typography.bodyMedium.tabular,
                color = cs.onSurfaceVariant,
            )
            occurrence.item.notes.takeIf { it.isNotBlank() }?.let { note ->
                Text(
                    text = note.bidiIsolate(),
                    style = MaterialTheme.typography.bodyMedium,
                    color = cs.onSurface,
                )
            }

            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Button(
                    onClick = {
                        onDismiss()
                        onStartPomodoro()
                    },
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 48.dp),
                ) {
                    Icon(Icons.Rounded.Timer, contentDescription = null, modifier = Modifier.size(ButtonDefaults.IconSize))
                    Spacer(Modifier.width(ButtonDefaults.IconSpacing))
                    Text("پومودورو", maxLines = 1)
                }
                OutlinedButton(
                    onClick = {
                        onDismiss()
                        onEdit()
                    },
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 48.dp),
                ) {
                    Text("ویرایش", maxLines = 1)
                }
                if (onMoveNextDay != null) {
                    OutlinedButton(
                        onClick = {
                            onDismiss()
                            onMoveNextDay()
                        },
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 48.dp),
                    ) {
                        Text(nextDayLabel, maxLines = 1)
                    }
                }
            }

            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                OutlinedButton(
                    onClick = {
                        onDismiss()
                        onReschedule()
                    },
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 48.dp),
                ) {
                    Icon(Icons.Rounded.CalendarMonth, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("تغییر تاریخ", maxLines = 1)
                }
                OutlinedButton(
                    onClick = {
                        onDismiss()
                        onSelectForBatch()
                    },
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 48.dp),
                ) {
                    Icon(Icons.Rounded.Checklist, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("انتخاب گروهی", maxLines = 1)
                }
            }
            Spacer(Modifier.height(6.dp))
        }
    }
}

/**
 * Clean Goals manager sheet accessible from `نمای برنامه` → `هدف‌ها`.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PlanGoalsSheet(
    goals: List<GoalEvent>,
    onAddGoal: () -> Unit,
    onEditGoal: (GoalEvent) -> Unit,
    onDismiss: () -> Unit,
) {
    val cs = MaterialTheme.colorScheme
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = cs.surfaceContainerLow,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "اهداف و رویدادهای پیش‌رو",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.semantics { heading() },
                )
                TextButton(
                    onClick = {
                        onDismiss()
                        onAddGoal()
                    },
                    modifier = Modifier.heightIn(min = 48.dp),
                ) {
                    Text("+ هدف جدید")
                }
            }
            if (goals.isEmpty()) {
                Text(
                    text = "هنوز هدفی ثبت نشده؛ برای نمایش شمارش معکوس روی صفحهٔ امروز یک هدف بساز.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = cs.onSurfaceVariant,
                )
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    goals.forEachIndexed { idx, goal ->
                        val j = runCatching {
                            JalaliCalendar.formatShort(LocalDate.parse(goal.targetDate))
                        }.getOrDefault(goal.targetDate)
                        Surface(
                            onClick = {
                                onDismiss()
                                onEditGoal(goal)
                            },
                            shape = segmentedItemShape(idx, goals.size, outer = 20.dp, inner = 6.dp),
                            color = cs.surfaceContainerHigh,
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .heightIn(min = 52.dp)
                                    .padding(horizontal = 16.dp, vertical = 12.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(goal.title.bidiIsolate(), style = MaterialTheme.typography.bodyLarge)
                                Text(j, style = MaterialTheme.typography.labelLarge.tabular, color = cs.primary)
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(8.dp))
        }
    }
}
