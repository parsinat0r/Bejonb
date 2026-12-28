package com.bejonb.feature.plan

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckBox
import androidx.compose.material.icons.rounded.CheckBoxOutlineBlank
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ChevronLeft
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.Inbox
import androidx.compose.material.icons.rounded.MoreVert
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.Repeat
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.bejonb.domain.date.JalaliCalendar
import com.bejonb.domain.engine.PlanDayGroup
import com.bejonb.domain.engine.PlanSection
import com.bejonb.domain.engine.PlanTimeframe
import com.bejonb.domain.engine.ResolvedStudyOccurrence
import com.bejonb.domain.model.ExternalCalendarEvent
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.StudyItemStatus
import com.bejonb.domain.model.TaskPriority
import com.bejonb.domain.text.bidiIsolate
import com.bejonb.domain.text.toPersianDigits
import com.bejonb.domain.text.toPersianDuration
import com.bejonb.feature.common.subjectPaletteFor
import com.bejonb.ui.designsystem.BejonbHaptics
import com.bejonb.ui.designsystem.BejonbShapes
import com.bejonb.ui.designsystem.SwipeRow
import com.bejonb.ui.designsystem.segmentedItemShape
import com.bejonb.ui.designsystem.tabular
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/**
 * Calm Things 3 / Todoist-inspired Planner toolbar (C10):
 * - Base mode: 3-button segmented bar (`امروز`/`روز انتخابی` | `روزهای بعد` | `صندوق {n}`).
 * - Secondary mode: compact context bar with optional range arrows and `برگشت به فهرست`.
 */
@Composable
fun PlanToolbar(
    state: PlanUiState,
    onSelectSection: (PlanSection) -> Unit,
    onReturnToBase: () -> Unit,
    onStepRange: (Int) -> Unit,
    onStepLogbook: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val cs = MaterialTheme.colorScheme
    val view = LocalView.current

    if (state.isBaseMode) {
        val isAway = state.selectedDate != state.today
        val dayLabel = if (isAway) "روز انتخابی" else "امروز"
        Surface(
            shape = CircleShape,
            color = cs.surfaceContainerLow,
            modifier = modifier.fillMaxWidth(),
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(4.dp),
                horizontalArrangement = Arrangement.spacedBy(4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                SectionTabButton(
                    label = dayLabel,
                    count = 0,
                    isSelected = state.section == PlanSection.DAY,
                    onClick = {
                        BejonbHaptics.tap(view)
                        onSelectSection(PlanSection.DAY)
                    },
                    modifier = Modifier.weight(1f),
                )
                SectionTabButton(
                    label = "روزهای بعد",
                    count = 0,
                    isSelected = state.section == PlanSection.UPCOMING,
                    onClick = {
                        BejonbHaptics.tap(view)
                        onSelectSection(PlanSection.UPCOMING)
                    },
                    modifier = Modifier.weight(1f),
                )
                SectionTabButton(
                    label = "صندوق",
                    count = state.inboxItems.size,
                    isSelected = state.section == PlanSection.INBOX,
                    onClick = {
                        BejonbHaptics.tap(view)
                        onSelectSection(PlanSection.INBOX)
                    },
                    modifier = Modifier.weight(1f),
                )
            }
        }
    } else {
        val contextTitle = when {
            state.section == PlanSection.LOGBOOK && state.viewMode == PlanViewMode.LIST -> "انجام‌شده‌ها"
            state.viewMode == PlanViewMode.CALENDAR -> {
                val j = JalaliCalendar.fromLocalDate(state.selectedDate)
                "نمای ماه · ${j.monthName} ${j.year.toPersianDigits()}"
            }
            state.viewMode == PlanViewMode.KANBAN -> "برد"
            state.viewMode == PlanViewMode.REVIEW -> "جعبهٔ مرور"
            state.timeframe == PlanTimeframe.WEEK -> "فهرست هفته"
            state.timeframe == PlanTimeframe.MONTH -> {
                val j = JalaliCalendar.fromLocalDate(state.selectedDate)
                "فهرست ${j.monthName} ${j.year.toPersianDigits()}"
            }
            else -> "همه وظایف"
        }
        val showRangeSteppers = (state.viewMode == PlanViewMode.CALENDAR) ||
            (state.viewMode == PlanViewMode.LIST && state.section != PlanSection.LOGBOOK &&
                (state.timeframe == PlanTimeframe.WEEK || state.timeframe == PlanTimeframe.MONTH))
        val showLogbookSteppers = state.viewMode == PlanViewMode.LIST && state.section == PlanSection.LOGBOOK

        Surface(
            shape = BejonbShapes.Control,
            color = cs.surfaceContainerLow,
            modifier = modifier.fillMaxWidth(),
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                if (showRangeSteppers || showLogbookSteppers) {
                    IconButton(
                        onClick = {
                            BejonbHaptics.tap(view)
                            if (showLogbookSteppers) onStepLogbook(-1) else onStepRange(-1)
                        },
                        modifier = Modifier.size(48.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.ChevronRight,
                            contentDescription = "بازه قبل",
                            tint = cs.onSurfaceVariant,
                        )
                    }
                }
                Text(
                    text = contextTitle,
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.SemiBold,
                    color = cs.onSurface,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier
                        .weight(1f)
                        .padding(horizontal = 4.dp),
                )
                if (showRangeSteppers || (showLogbookSteppers && state.logbookEnd.isBefore(state.today))) {
                    IconButton(
                        onClick = {
                            BejonbHaptics.tap(view)
                            if (showLogbookSteppers) onStepLogbook(1) else onStepRange(1)
                        },
                        modifier = Modifier.size(48.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.ChevronLeft,
                            contentDescription = "بازه بعد",
                            tint = cs.onSurfaceVariant,
                        )
                    }
                }
                Surface(
                    onClick = {
                        BejonbHaptics.tap(view)
                        onReturnToBase()
                    },
                    shape = CircleShape,
                    color = cs.surfaceContainerHigh,
                    modifier = Modifier.heightIn(min = 48.dp),
                ) {
                    Box(
                        modifier = Modifier.padding(horizontal = 12.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = "برگشت به فهرست",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.SemiBold,
                            color = cs.primary,
                            maxLines = 1,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SectionTabButton(
    label: String,
    count: Int,
    isSelected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val cs = MaterialTheme.colorScheme
    Surface(
        onClick = onClick,
        shape = CircleShape,
        color = if (isSelected) cs.primaryContainer else Color.Transparent,
        modifier = modifier
            .heightIn(min = 48.dp)
            .semantics { selected = isSelected },
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                color = if (isSelected) cs.onPrimaryContainer else cs.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            if (count > 0) {
                Spacer(Modifier.width(6.dp))
                val badgeBg = if (isSelected) {
                    cs.onPrimaryContainer.copy(alpha = 0.14f)
                } else {
                    cs.onSurfaceVariant.copy(alpha = 0.14f)
                }
                Box(
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(badgeBg)
                        .padding(horizontal = 6.dp, vertical = 1.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = count.toPersianDigits(),
                        style = MaterialTheme.typography.labelSmall.tabular,
                        color = if (isSelected) cs.onPrimaryContainer else cs.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

/**
 * Full-day capacity header with RTL dual progress meter (planned + done vs cap),
 * clickable capacity pill, and circular 48dp `+` button scoped to that date.
 */
@Composable
fun PlanDayHeader(
    group: PlanDayGroup,
    today: LocalDate,
    onAdd: () -> Unit,
    onEditCap: () -> Unit,
    onReturnToday: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    val cs = MaterialTheme.colorScheme
    val view = LocalView.current
    val dayLong = remember(group.date) { JalaliCalendar.fromLocalDate(group.date).formatLongPersian() }
    val headingText = when (group.date) {
        today -> "امروز · ${JalaliCalendar.formatShort(group.date)}"
        today.plusDays(1) -> "فردا · ${JalaliCalendar.formatShort(group.date)}"
        else -> dayLong
    }
    val overCap = group.isOverCapacity
    val plannedRatio = if (group.capMinutes > 0) {
        (group.plannedMinutes.toFloat() / group.capMinutes).coerceIn(0f, 1f)
    } else {
        if (group.plannedMinutes > 0) 1f else 0f
    }
    val doneRatio = if (group.capMinutes > 0) {
        (group.completedMinutes.toFloat() / group.capMinutes).coerceIn(0f, plannedRatio)
    } else {
        0f
    }

    Column(
        modifier = modifier
            .fillMaxWidth()
            .padding(top = 6.dp, bottom = 4.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        text = headingText,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = if (group.date == today) cs.primary else cs.onSurface,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f, fill = false),
                    )
                    if (onReturnToday != null && group.date != today) {
                        Surface(
                            onClick = {
                                BejonbHaptics.tap(view)
                                onReturnToday()
                            },
                            shape = CircleShape,
                            color = cs.secondaryContainer,
                        ) {
                            Text(
                                text = "امروز",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.SemiBold,
                                color = cs.onSecondaryContainer,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                            )
                        }
                    }
                }
                val summarySuffix = when {
                    overCap -> " · اضافه ظرفیت"
                    group.isClosed -> " · ظرفیت صفر"
                    else -> ""
                }
                Text(
                    text = "کل روز: ${group.completedMinutes.toPersianDigits()} از ${group.plannedMinutes.toPersianDigits()} دقیقه انجام شده$summarySuffix",
                    style = MaterialTheme.typography.bodySmall.tabular,
                    color = if (overCap) cs.error else cs.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Surface(
                    onClick = {
                        BejonbHaptics.tap(view)
                        onEditCap()
                    },
                    shape = CircleShape,
                    color = cs.surfaceContainerHigh,
                    modifier = Modifier
                        .heightIn(min = 48.dp)
                        .semantics {
                            contentDescription = "ویرایش ظرفیت روز، ${group.capMinutes.toPersianDigits()} دقیقه ظرفیت"
                        },
                ) {
                    Box(
                        modifier = Modifier.padding(horizontal = 12.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = "${group.capMinutes.toPersianDigits()} دقیقه",
                            style = MaterialTheme.typography.labelMedium.tabular,
                            color = cs.onSurface,
                            maxLines = 1,
                        )
                    }
                }
                Surface(
                    onClick = {
                        BejonbHaptics.tap(view)
                        onAdd()
                    },
                    shape = CircleShape,
                    color = cs.primaryContainer,
                    contentColor = cs.onPrimaryContainer,
                    modifier = Modifier
                        .size(48.dp)
                        .semantics {
                            contentDescription = "افزودن وظیفه به $dayLong"
                        },
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Rounded.Add,
                            contentDescription = null,
                            modifier = Modifier.size(20.dp),
                        )
                    }
                }
            }
        }

        // RTL dual capacity meter (planned vs done)
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(6.dp)
                .clip(CircleShape)
                .background(cs.surfaceContainerHighest),
        ) {
            if (plannedRatio > 0f) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(plannedRatio)
                        .fillMaxHeight()
                        .align(Alignment.CenterStart)
                        .clip(CircleShape)
                        .background(if (overCap) cs.error else cs.primary),
                )
            }
            if (doneRatio > 0f) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(doneRatio)
                        .fillMaxHeight()
                        .align(Alignment.CenterStart)
                        .clip(CircleShape)
                        .background(cs.secondary),
                )
            }
        }
    }
}

/**
 * Shared actionable task row for Plan (List, Upcoming, Calendar agenda, Inbox, Logbook, Board).
 * Supports physical SwipeRow (right = complete, left = details), Play focus trigger, ellipsis,
 * and long-press multi-selection.
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun PlanTaskRow(
    occurrence: ResolvedStudyOccurrence,
    index: Int,
    totalCount: Int,
    selected: Boolean,
    selectionMode: Boolean,
    onToggleSelect: () -> Unit,
    onToggleDone: () -> Unit,
    onOpenDetails: () -> Unit,
    onPlay: (() -> Unit)? = null,
    dateLabel: String? = null,
    allowSwipe: Boolean = true,
    modifier: Modifier = Modifier,
) {
    val cs = MaterialTheme.colorScheme
    val view = LocalView.current
    val shape = segmentedItemShape(index, totalCount, outer = 22.dp, inner = 6.dp)
    val palette = subjectPaletteFor(occurrence.subject?.colorTokenIndex ?: 0)
    val priorityColor = when (occurrence.item.priority) {
        TaskPriority.P1 -> cs.error
        TaskPriority.P2 -> cs.tertiary
        TaskPriority.P3 -> cs.primary
        TaskPriority.P4 -> palette.accent.copy(alpha = 0.45f)
    }
    val barColor = if (occurrence.done) priorityColor.copy(alpha = 0.35f) else priorityColor

    val rowContent: @Composable () -> Unit = {
        Surface(
            shape = shape,
            color = when {
                selected -> cs.primaryContainer.copy(alpha = 0.65f)
                occurrence.done -> cs.surfaceContainerLow
                else -> cs.surfaceContainer
            },
            border = if (selected) BorderStroke(1.5.dp, cs.primary) else null,
            modifier = modifier
                .fillMaxWidth()
                .clip(shape)
                .combinedClickable(
                    onClick = {
                        BejonbHaptics.tap(view)
                        if (selectionMode) onToggleSelect() else onOpenDetails()
                    },
                    onLongClick = {
                        BejonbHaptics.tap(view)
                        onToggleSelect()
                    },
                ),
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(IntrinsicSize.Min)
                    .padding(start = 6.dp, end = 4.dp, top = 6.dp, bottom = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(2.dp),
            ) {
                Box(
                    modifier = Modifier
                        .width(3.5.dp)
                        .fillMaxHeight()
                        .padding(vertical = 6.dp)
                        .clip(CircleShape)
                        .background(barColor),
                )

                IconButton(
                    onClick = {
                        BejonbHaptics.tap(view)
                        if (selectionMode) onToggleSelect() else onToggleDone()
                    },
                    modifier = Modifier.size(48.dp),
                ) {
                    if (selectionMode) {
                        Icon(
                            imageVector = if (selected) Icons.Rounded.CheckBox else Icons.Rounded.CheckBoxOutlineBlank,
                            contentDescription = if (selected) "لغو انتخاب" else "انتخاب وظیفه",
                            tint = if (selected) cs.primary else cs.onSurfaceVariant,
                        )
                    } else {
                        Icon(
                            imageVector = if (occurrence.done) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
                            contentDescription = if (occurrence.done) "بازگرداندن به انجام‌نشده" else "تکمیل وظیفه",
                            tint = when {
                                occurrence.done -> cs.secondary
                                occurrence.item.priority == TaskPriority.P4 -> cs.onSurfaceVariant
                                else -> priorityColor
                            },
                        )
                    }
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .padding(horizontal = 2.dp),
                    verticalArrangement = Arrangement.spacedBy(2.dp),
                ) {
                    Text(
                        text = occurrence.item.title.bidiIsolate(),
                        style = MaterialTheme.typography.titleSmall.copy(
                            textDecoration = if (occurrence.done) TextDecoration.LineThrough else TextDecoration.None,
                        ),
                        color = if (occurrence.done) cs.onSurfaceVariant else cs.onSurface,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp),
                    ) {
                        if (occurrence.item.priority != TaskPriority.P4) {
                            Icon(
                                imageVector = Icons.Rounded.Flag,
                                contentDescription = occurrence.item.priority.labelFa,
                                modifier = Modifier.size(12.dp),
                                tint = priorityColor,
                            )
                        }
                        val timePrefix = occurrence.item.scheduledTime?.let { "${it.toPersianDigits()} · " }.orEmpty()
                        val subjectName = occurrence.subject?.name ?: "عمومی"
                        val durationText = occurrence.item.estimatedMinutes.toPersianDuration()
                        val datePart = dateLabel?.let { " · $it" }.orEmpty()
                        Text(
                            text = "$timePrefix$subjectName · $durationText$datePart",
                            style = MaterialTheme.typography.bodySmall.tabular,
                            color = cs.onSurfaceVariant,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f, fill = false),
                        )
                        if (occurrence.item.isRecurring) {
                            Icon(
                                imageVector = Icons.Rounded.Repeat,
                                contentDescription = "تکرارشونده",
                                modifier = Modifier.size(13.dp),
                                tint = cs.primary,
                            )
                        }
                    }
                }

                if (!selectionMode) {
                    if (!occurrence.done && onPlay != null) {
                        IconButton(
                            onClick = {
                                BejonbHaptics.tap(view)
                                onPlay()
                            },
                            modifier = Modifier.size(48.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.PlayArrow,
                                contentDescription = "شروع تمرکز برای ${occurrence.item.title.bidiIsolate()}، ${occurrence.item.estimatedMinutes.toPersianDigits()} دقیقه",
                                tint = cs.primary,
                                modifier = Modifier.size(22.dp),
                            )
                        }
                    }
                    IconButton(
                        onClick = {
                            BejonbHaptics.tap(view)
                            onOpenDetails()
                        },
                        modifier = Modifier.size(48.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.MoreVert,
                            contentDescription = "کنش‌های ${occurrence.item.title.bidiIsolate()}",
                            tint = cs.onSurfaceVariant,
                            modifier = Modifier.size(20.dp),
                        )
                    }
                }
            }
        }
    }

    if (allowSwipe && !occurrence.done && !selectionMode) {
        SwipeRow(
            shape = shape,
            onSwipeRight = onToggleDone,
            onSwipeLeft = onOpenDetails,
            rightActionLabel = "تکمیل وظیفه",
            leftActionLabel = "جزئیات و ویرایش",
        ) {
            rowContent()
        }
    } else {
        rowContent()
    }
}

/**
 * Complete Jalali month grid with capacity load bars, zero-cap/overload markers,
 * legend, and selected-day agenda + device calendar events below (C10 / VP16 / U07).
 */
@Composable
fun PlanCalendarView(
    monthGroups: List<PlanDayGroup>,
    selectedDate: LocalDate,
    today: LocalDate,
    selectedDateEvents: List<ExternalCalendarEvent>,
    calendarEventDates: Set<String>,
    selectedItemIds: Set<String>,
    onSelectDate: (LocalDate) -> Unit,
    onAdd: (LocalDate) -> Unit,
    onEditCap: (PlanDayGroup) -> Unit,
    onToggleSelect: (String) -> Unit,
    onToggleDone: (ResolvedStudyOccurrence) -> Unit,
    onOpenDetails: (ResolvedStudyOccurrence) -> Unit,
    onPlay: (ResolvedStudyOccurrence) -> Unit,
    modifier: Modifier = Modifier,
) {
    val cs = MaterialTheme.colorScheme
    val view = LocalView.current
    val weekdays = remember { listOf("ش", "ی", "د", "س", "چ", "پ", "ج") }
    val firstDate = monthGroups.firstOrNull()?.date
    val leading = remember(firstDate) {
        firstDate?.let { (it.dayOfWeek.value + 1) % 7 } ?: 0
    }
    val weeks = remember(monthGroups, leading) {
        val slots = ArrayList<PlanDayGroup?>(leading + monthGroups.size)
        repeat(leading) { slots += null }
        slots.addAll(monthGroups)
        slots.chunked(7)
    }
    val selectedGroup = remember(monthGroups, selectedDate) {
        monthGroups.firstOrNull { it.date == selectedDate } ?: monthGroups.firstOrNull()
    }

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Surface(
            shape = BejonbShapes.Card,
            color = cs.surfaceContainerLow,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(8.dp),
                verticalArrangement = Arrangement.spacedBy(2.dp),
            ) {
                Row(modifier = Modifier.fillMaxWidth()) {
                    weekdays.forEachIndexed { idx, label ->
                        Text(
                            text = label,
                            style = MaterialTheme.typography.labelSmall,
                            color = if (idx == 6) cs.error else cs.onSurfaceVariant,
                            textAlign = TextAlign.Center,
                            modifier = Modifier
                                .weight(1f)
                                .padding(vertical = 4.dp),
                        )
                    }
                }
                weeks.forEach { week ->
                    Row(modifier = Modifier.fillMaxWidth()) {
                        for (col in 0 until 7) {
                            val group = week.getOrNull(col)
                            if (group == null) {
                                Spacer(modifier = Modifier.weight(1f))
                            } else {
                                val isSelected = group.date == selectedDate
                                val isToday = group.date == today
                                val over = group.isOverCapacity
                                val closed = group.isClosed
                                val hasCalEvent = group.date.toString() in calendarEventDates
                                val loadRatio = when {
                                    group.capMinutes > 0 -> (group.plannedMinutes.toFloat() / group.capMinutes).coerceIn(0f, 1f)
                                    group.plannedMinutes > 0 -> 1f
                                    else -> 0f
                                }
                                val jDay = JalaliCalendar.fromLocalDate(group.date).day
                                val dayLong = JalaliCalendar.fromLocalDate(group.date).formatLongPersian()
                                val a11yDesc = buildString {
                                    append(dayLong)
                                    append("، ${group.rows.size.toPersianDigits()} وظیفه")
                                    append("، ${group.plannedMinutes.toPersianDigits()} از ${group.capMinutes.toPersianDigits()} دقیقه")
                                    if (closed) append("، تعطیل")
                                    if (over) append("، ${group.excessMinutes.toPersianDigits()} دقیقه اضافه ظرفیت")
                                }

                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .heightIn(min = 54.dp)
                                        .padding(2.dp)
                                        .clip(BejonbShapes.Chip)
                                        .then(
                                            when {
                                                isSelected -> Modifier.background(cs.primary)
                                                isToday -> Modifier
                                                    .background(cs.primaryContainer.copy(alpha = 0.45f))
                                                    .border(1.5.dp, cs.primary, BejonbShapes.Chip)
                                                else -> Modifier
                                            },
                                        )
                                        .clickable(role = Role.Button) {
                                            BejonbHaptics.tap(view)
                                            onSelectDate(group.date)
                                        }
                                        .semantics {
                                            contentDescription = a11yDesc
                                            selected = isSelected
                                        }
                                        .padding(horizontal = 2.dp, vertical = 4.dp),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Column(
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(2.dp),
                                    ) {
                                        Text(
                                            text = jDay.toPersianDigits(),
                                            style = MaterialTheme.typography.labelLarge.tabular,
                                            fontWeight = FontWeight.Bold,
                                            color = when {
                                                isSelected -> cs.onPrimary
                                                closed -> cs.onSurfaceVariant
                                                else -> cs.onSurface
                                            },
                                        )
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(2.dp),
                                            modifier = Modifier.heightIn(min = 12.dp),
                                        ) {
                                            if (group.rows.isNotEmpty()) {
                                                Text(
                                                    text = group.rows.size.toPersianDigits(),
                                                    style = MaterialTheme.typography.labelSmall.tabular,
                                                    color = if (isSelected) cs.onPrimary else cs.onSurfaceVariant,
                                                )
                                            }
                                            if (over) {
                                                Text(
                                                    text = "!",
                                                    style = MaterialTheme.typography.labelSmall,
                                                    fontWeight = FontWeight.Bold,
                                                    color = if (isSelected) cs.onPrimary else cs.error,
                                                )
                                            } else if (closed) {
                                                Text(
                                                    text = "×",
                                                    style = MaterialTheme.typography.labelSmall,
                                                    fontWeight = FontWeight.Bold,
                                                    color = if (isSelected) cs.onPrimary else cs.onSurfaceVariant,
                                                )
                                            } else if (hasCalEvent && group.rows.isEmpty()) {
                                                Box(
                                                    modifier = Modifier
                                                        .size(5.dp)
                                                        .clip(CircleShape)
                                                        .background(if (isSelected) cs.onPrimary else cs.tertiary),
                                                )
                                            }
                                        }
                                        if (loadRatio > 0f) {
                                            Box(
                                                modifier = Modifier
                                                    .fillMaxWidth(0.72f)
                                                    .height(3.dp)
                                                    .clip(CircleShape)
                                                    .background(
                                                        if (isSelected) cs.onPrimary.copy(alpha = 0.25f)
                                                        else cs.onSurface.copy(alpha = 0.12f),
                                                    ),
                                            ) {
                                                Box(
                                                    modifier = Modifier
                                                        .fillMaxWidth(loadRatio)
                                                        .fillMaxHeight()
                                                        .align(Alignment.CenterStart)
                                                        .clip(CircleShape)
                                                        .background(
                                                            when {
                                                                isSelected -> cs.onPrimary
                                                                over -> cs.error
                                                                else -> cs.primary
                                                            },
                                                        ),
                                                )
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

        // Compact legend row
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(14.dp, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Box(
                    modifier = Modifier
                        .size(width = 12.dp, height = 3.dp)
                        .clip(CircleShape)
                        .background(cs.primary),
                )
                Text("بار روز", style = MaterialTheme.typography.labelMedium, color = cs.onSurfaceVariant)
            }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("!", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold, color = cs.error)
                Text("اضافه ظرفیت", style = MaterialTheme.typography.labelMedium, color = cs.onSurfaceVariant)
            }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("×", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold, color = cs.onSurfaceVariant)
                Text("ظرفیت صفر", style = MaterialTheme.typography.labelMedium, color = cs.onSurfaceVariant)
            }
        }

        // Selected day agenda below grid
        if (selectedGroup != null) {
            Surface(
                shape = BejonbShapes.Card,
                color = cs.surfaceContainerLow,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    PlanDayHeader(
                        group = selectedGroup,
                        today = today,
                        onAdd = { onAdd(selectedGroup.date) },
                        onEditCap = { onEditCap(selectedGroup) },
                    )
                    if (selectedDateEvents.isNotEmpty()) {
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            val timeFmt = remember { DateTimeFormatter.ofPattern("HH:mm") }
                            val zone = remember { ZoneId.systemDefault() }
                            selectedDateEvents.forEach { ev ->
                                val timeText = if (ev.isAllDay) {
                                    "تمام روز"
                                } else {
                                    val t = Instant.ofEpochMilli(ev.startEpochMillis).atZone(zone).toLocalTime()
                                    t.format(timeFmt).toPersianDigits()
                                }
                                Surface(
                                    shape = BejonbShapes.Chip,
                                    color = cs.tertiaryContainer.copy(alpha = 0.55f),
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    ) {
                                        Icon(
                                            imageVector = Icons.Rounded.Event,
                                            contentDescription = null,
                                            modifier = Modifier.size(15.dp),
                                            tint = cs.onTertiaryContainer,
                                        )
                                        Text(
                                            text = "${ev.title.bidiIsolate()} · $timeText",
                                            style = MaterialTheme.typography.labelMedium,
                                            color = cs.onTertiaryContainer,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                    }
                                }
                            }
                        }
                    }
                    if (selectedGroup.rows.isEmpty()) {
                        Text(
                            text = "برای این روز وظیفه‌ای ثبت نشده.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = cs.onSurfaceVariant,
                            modifier = Modifier.padding(vertical = 6.dp),
                        )
                    } else {
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            selectedGroup.rows.forEachIndexed { idx, occ ->
                                PlanTaskRow(
                                    occurrence = occ,
                                    index = idx,
                                    totalCount = selectedGroup.rows.size,
                                    selected = occ.item.id in selectedItemIds,
                                    selectionMode = selectedItemIds.isNotEmpty(),
                                    onToggleSelect = { onToggleSelect(occ.item.id) },
                                    onToggleDone = { onToggleDone(occ) },
                                    onOpenDetails = { onOpenDetails(occ) },
                                    onPlay = { onPlay(occ) },
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

/**
 * Collapsible Inbox + status lanes Board matching Web PlanBoard (C10 / C12 / VP16 / U09).
 * Status buttons never run on recurring tasks and remain strictly separate from Focus timer.
 */
@Composable
fun PlanBoardView(
    rows: List<ResolvedStudyOccurrence>,
    inbox: List<ResolvedStudyOccurrence>,
    today: LocalDate,
    selectedItemIds: Set<String>,
    onScheduleInbox: (StudyItem, LocalDate) -> Unit,
    onPickDateForInbox: (StudyItem) -> Unit,
    onSetStatus: (StudyItem, StudyItemStatus) -> Unit,
    onToggleSelect: (String) -> Unit,
    onToggleDone: (ResolvedStudyOccurrence) -> Unit,
    onOpenDetails: (ResolvedStudyOccurrence) -> Unit,
    onPlay: (ResolvedStudyOccurrence) -> Unit,
    modifier: Modifier = Modifier,
) {
    val cs = MaterialTheme.colorScheme
    val tomorrow = remember(today) { today.plusDays(1) }
    val datedRows = remember(rows) { rows.filter { it.occurrenceDate.isNotBlank() } }
    val todoRows = remember(datedRows) { datedRows.filter { !it.done && it.item.status == StudyItemStatus.TODO } }
    val inProgressRows = remember(datedRows) { datedRows.filter { !it.done && it.item.status == StudyItemStatus.IN_PROGRESS } }
    val doneRows = remember(datedRows) { datedRows.filter { it.done || it.item.status == StudyItemStatus.DONE } }

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        if (inbox.isNotEmpty()) {
            BoardLane(
                title = "صندوق",
                count = inbox.size,
                highlighted = true,
                initiallyOpen = true,
                leadingIcon = {
                    Icon(
                        imageVector = Icons.Rounded.Inbox,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                        tint = cs.primary,
                    )
                },
            ) {
                inbox.forEach { occ ->
                    Surface(
                        shape = BejonbShapes.Control,
                        color = cs.surfaceContainer,
                        border = BorderStroke(1.dp, cs.outlineVariant.copy(alpha = 0.42f)),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(
                            modifier = Modifier.padding(8.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            PlanTaskRow(
                                occurrence = occ,
                                index = 0,
                                totalCount = 1,
                                selected = occ.item.id in selectedItemIds,
                                selectionMode = selectedItemIds.isNotEmpty(),
                                onToggleSelect = { onToggleSelect(occ.item.id) },
                                onToggleDone = { onToggleDone(occ) },
                                onOpenDetails = { onOpenDetails(occ) },
                                onPlay = { onPlay(occ) },
                                dateLabel = "صندوق",
                                allowSwipe = false,
                            )
                            Row(
                                modifier = Modifier.padding(horizontal = 4.dp),
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                FilterChip(
                                    selected = false,
                                    onClick = { onScheduleInbox(occ.item, today) },
                                    label = { Text("امروز", maxLines = 1) },
                                    modifier = Modifier.heightIn(min = 48.dp),
                                )
                                FilterChip(
                                    selected = false,
                                    onClick = { onScheduleInbox(occ.item, tomorrow) },
                                    label = { Text("فردا", maxLines = 1) },
                                    modifier = Modifier.heightIn(min = 48.dp),
                                )
                                FilterChip(
                                    selected = false,
                                    onClick = { onPickDateForInbox(occ.item) },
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

        val lanes = listOf(
            Triple(StudyItemStatus.TODO, "برای انجام", todoRows),
            Triple(StudyItemStatus.IN_PROGRESS, "در حال انجام", inProgressRows),
            Triple(StudyItemStatus.DONE, "انجام‌شده", doneRows),
        )
        lanes.forEach { (laneStatus, laneTitle, laneItems) ->
            BoardLane(
                title = laneTitle,
                count = laneItems.size,
                highlighted = false,
                initiallyOpen = laneItems.isNotEmpty(),
            ) {
                if (laneItems.isEmpty()) {
                    Text(
                        text = "موردی در این ستون نیست",
                        style = MaterialTheme.typography.bodyMedium,
                        color = cs.onSurfaceVariant,
                        modifier = Modifier.padding(vertical = 4.dp),
                    )
                } else {
                    laneItems.forEach { occ ->
                        val shortDate = runCatching {
                            JalaliCalendar.formatShort(LocalDate.parse(occ.occurrenceDate))
                        }.getOrDefault(occ.occurrenceDate)
                        Surface(
                            shape = BejonbShapes.Control,
                            color = cs.surfaceContainer,
                            border = BorderStroke(1.dp, cs.outlineVariant.copy(alpha = 0.42f)),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Column(
                                modifier = Modifier.padding(8.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                PlanTaskRow(
                                    occurrence = occ,
                                    index = 0,
                                    totalCount = 1,
                                    selected = occ.item.id in selectedItemIds,
                                    selectionMode = selectedItemIds.isNotEmpty(),
                                    onToggleSelect = { onToggleSelect(occ.item.id) },
                                    onToggleDone = { onToggleDone(occ) },
                                    onOpenDetails = { onOpenDetails(occ) },
                                    onPlay = if (occ.done) null else ({ onPlay(occ) }),
                                    dateLabel = shortDate,
                                    allowSwipe = false,
                                )
                                if (!occ.item.isRecurring && laneStatus != StudyItemStatus.DONE) {
                                    val nextStatus = if (laneStatus == StudyItemStatus.TODO) {
                                        StudyItemStatus.IN_PROGRESS
                                    } else {
                                        StudyItemStatus.TODO
                                    }
                                    val btnLabel = if (laneStatus == StudyItemStatus.TODO) {
                                        "شروع"
                                    } else {
                                        "بازگشت به برای انجام"
                                    }
                                    val a11yLabel = if (laneStatus == StudyItemStatus.TODO) {
                                        "شروع: ${occ.item.title.bidiIsolate()}"
                                    } else {
                                        "بازگشت به برای انجام: ${occ.item.title.bidiIsolate()}"
                                    }
                                    Row(modifier = Modifier.padding(horizontal = 4.dp)) {
                                        if (laneStatus == StudyItemStatus.TODO) {
                                            FilledTonalButton(
                                                onClick = { onSetStatus(occ.item, nextStatus) },
                                                modifier = Modifier
                                                    .heightIn(min = 48.dp)
                                                    .semantics { contentDescription = a11yLabel },
                                            ) {
                                                Text(btnLabel, maxLines = 1)
                                            }
                                        } else {
                                            TextButton(
                                                onClick = { onSetStatus(occ.item, nextStatus) },
                                                modifier = Modifier
                                                    .heightIn(min = 48.dp)
                                                    .semantics { contentDescription = a11yLabel },
                                            ) {
                                                Text(btnLabel, maxLines = 1)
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

@Composable
private fun BoardLane(
    title: String,
    count: Int,
    highlighted: Boolean,
    initiallyOpen: Boolean,
    leadingIcon: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit,
) {
    val cs = MaterialTheme.colorScheme
    var expanded by remember(initiallyOpen) { mutableStateOf(initiallyOpen) }
    Surface(
        shape = BejonbShapes.Card,
        color = cs.surfaceContainerLow,
        border = BorderStroke(
            width = 1.dp,
            color = if (highlighted) cs.primary.copy(alpha = 0.35f) else cs.outlineVariant.copy(alpha = 0.55f),
        ),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 44.dp)
                    .clip(BejonbShapes.Chip)
                    .clickable(role = Role.Button) { expanded = !expanded }
                    .padding(horizontal = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    leadingIcon?.invoke()
                    Text(
                        text = title,
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = cs.primary,
                    )
                }
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Surface(
                        shape = CircleShape,
                        color = cs.surfaceContainerHigh,
                    ) {
                        Text(
                            text = count.toPersianDigits(),
                            style = MaterialTheme.typography.labelMedium.tabular,
                            color = cs.onSurfaceVariant,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                        )
                    }
                    Icon(
                        imageVector = if (expanded) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
                        contentDescription = if (expanded) "بستن" else "باز کردن",
                        tint = cs.onSurfaceVariant,
                        modifier = Modifier.size(18.dp),
                    )
                }
            }
            AnimatedVisibility(visible = expanded) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    content()
                }
            }
        }
    }
}
