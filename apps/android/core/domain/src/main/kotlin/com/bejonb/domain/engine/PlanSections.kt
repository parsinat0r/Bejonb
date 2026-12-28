package com.bejonb.domain.engine

import com.bejonb.domain.date.JalaliCalendar
import com.bejonb.domain.model.DayOverride
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.Subject
import java.time.LocalDate
import java.time.temporal.ChronoUnit

/**
 * Primary sections in the calm Planner layout (ported from Web C09–C12).
 * DAY shows the active timeframe agenda, UPCOMING shows the next 7 non-empty days,
 * INBOX shows undated pending one-offs, and LOGBOOK shows completed history.
 */
enum class PlanSection {
    DAY,
    UPCOMING,
    INBOX,
    LOGBOOK,
}

enum class TriageReason {
    OVERDUE,
    CAPACITY,
}

data class PlanDayGroup(
    val date: LocalDate,
    val rows: List<ResolvedStudyOccurrence>,
    val plannedMinutes: Int,
    val completedMinutes: Int,
    val capMinutes: Int,
) {
    val isClosed: Boolean get() = capMinutes == 0
    val isOverCapacity: Boolean get() = plannedMinutes > capMinutes
    val excessMinutes: Int get() = (plannedMinutes - capMinutes).coerceAtLeast(0)
}

data class LogbookGroup(
    val date: LocalDate?,
    val rows: List<ResolvedStudyOccurrence>,
)

data class TriageCandidate(
    val occurrence: ResolvedStudyOccurrence,
    val reason: TriageReason,
    val suggestedDate: LocalDate?,
)

/**
 * Pure Kotlin planning projections shared by the Android Planner UI and ViewModel tests.
 * Day capacity totals are always computed from all active items (never distorted by group filters).
 */
object PlanSections {
    const val DEFAULT_DAILY_CAP_MINUTES = 240
    const val TRIAGE_WINDOW_DAYS = 7

    private fun activeItemsOf(items: List<StudyItem>): List<StudyItem> =
        items.filter { it.deletedAt == null && !it.isArchived }

    private fun isDone(
        item: StudyItem,
        occurrenceKey: String,
        completions: Map<Pair<String, String>, ItemCompletion>,
    ): Boolean = completions[item.id to occurrenceKey]?.takeIf { it.deletedAt == null }?.done == true

    private fun resolveRow(
        item: StudyItem,
        date: LocalDate?,
        occurrenceKey: String,
        includeCompletion: Boolean,
        completions: Map<Pair<String, String>, ItemCompletion>,
        subjects: Map<String, Subject>,
    ): ResolvedStudyOccurrence {
        val comp = if (includeCompletion) {
            completions[item.id to occurrenceKey]?.takeIf { it.deletedAt == null }
        } else {
            null
        }
        return ResolvedStudyOccurrence(
            item = item,
            subject = item.subjectId?.let { subjects[it] },
            occurrenceDate = date?.toString().orEmpty(),
            occurrenceKey = occurrenceKey,
            done = comp?.done == true,
            actualMinutes = comp?.actualMinutes ?: 0,
        )
    }

    private fun dayComparator(): Comparator<ResolvedStudyOccurrence> =
        compareBy<ResolvedStudyOccurrence> { it.done }
            .thenBy { it.item.priority.level }
            .thenBy { it.item.scheduledTime ?: "99:99" }
            .thenBy { it.item.sortOrder }
            .thenBy { it.item.createdAt }
            .thenBy { it.item.id }

    fun buildDayGroup(
        date: LocalDate,
        activeItems: List<StudyItem>,
        completions: Map<Pair<String, String>, ItemCompletion>,
        subjects: Map<String, Subject>,
        overrides: Map<String, DayOverride>,
        subjectFilterId: String? = null,
        defaultCapMinutes: Int = DEFAULT_DAILY_CAP_MINUTES,
    ): PlanDayGroup {
        val snapshot = UniversalPlanEngine.computeDaySnapshot(
            date = date,
            items = activeItems,
            completions = completions,
            subjects = subjects,
            dayOverride = overrides[date.toString()],
            defaultDailyCapMinutes = defaultCapMinutes,
        )
        val seen = HashSet<Pair<String, String>>()
        val rows = snapshot.scheduledItems
            .asSequence()
            .filter { subjectFilterId == null || it.item.subjectId == subjectFilterId }
            .filter { seen.add(it.item.id to it.occurrenceKey) }
            .sortedWith(dayComparator())
            .toList()
        return PlanDayGroup(
            date = date,
            rows = rows,
            plannedMinutes = snapshot.plannedMinutes,
            completedMinutes = snapshot.completedMinutes,
            capMinutes = snapshot.dailyCapMinutes,
        )
    }

    fun upcomingDays(
        startDate: LocalDate,
        count: Int = 7,
        items: List<StudyItem>,
        completions: Map<Pair<String, String>, ItemCompletion>,
        subjects: Map<String, Subject> = emptyMap(),
        overrides: Map<String, DayOverride> = emptyMap(),
        subjectFilterId: String? = null,
        defaultCapMinutes: Int = DEFAULT_DAILY_CAP_MINUTES,
    ): List<PlanDayGroup> {
        val active = activeItemsOf(items)
        val safeCount = count.coerceAtLeast(0)
        return (0 until safeCount).map { offset ->
            buildDayGroup(
                date = startDate.plusDays(offset.toLong()),
                activeItems = active,
                completions = completions,
                subjects = subjects,
                overrides = overrides,
                subjectFilterId = subjectFilterId,
                defaultCapMinutes = defaultCapMinutes,
            )
        }
    }

    fun monthDays(
        anchorDate: LocalDate,
        items: List<StudyItem>,
        completions: Map<Pair<String, String>, ItemCompletion>,
        subjects: Map<String, Subject> = emptyMap(),
        overrides: Map<String, DayOverride> = emptyMap(),
        subjectFilterId: String? = null,
        defaultCapMinutes: Int = DEFAULT_DAILY_CAP_MINUTES,
    ): List<PlanDayGroup> {
        val active = activeItemsOf(items)
        val j = JalaliCalendar.fromLocalDate(anchorDate)
        val len = JalaliCalendar.monthLength(j.year, j.month)
        val start = JalaliCalendar.toLocalDate(j.year, j.month, 1)
        return (0 until len).map { offset ->
            buildDayGroup(
                date = start.plusDays(offset.toLong()),
                activeItems = active,
                completions = completions,
                subjects = subjects,
                overrides = overrides,
                subjectFilterId = subjectFilterId,
                defaultCapMinutes = defaultCapMinutes,
            )
        }
    }

    fun shiftJalaliMonthClamped(date: LocalDate, deltaMonths: Int): LocalDate {
        val j = JalaliCalendar.fromLocalDate(date)
        val idx = j.year * 12 + (j.month - 1) + deltaMonths
        val year = Math.floorDiv(idx, 12)
        val month = Math.floorMod(idx, 12) + 1
        if (year < 1) return date
        val day = j.day.coerceAtMost(JalaliCalendar.monthLength(year, month))
        return JalaliCalendar.toLocalDate(year, month, day)
    }

    fun inboxItems(
        items: List<StudyItem>,
        completions: Map<Pair<String, String>, ItemCompletion>,
        subjects: Map<String, Subject> = emptyMap(),
        subjectFilterId: String? = null,
        includeDone: Boolean = false,
    ): List<ResolvedStudyOccurrence> =
        activeItemsOf(items)
            .asSequence()
            .filter { !it.isRecurring && it.scheduledDate == null }
            .filter { subjectFilterId == null || it.subjectId == subjectFilterId }
            .map { item ->
                resolveRow(
                    item = item,
                    date = null,
                    occurrenceKey = ItemCompletion.ONCE,
                    includeCompletion = true,
                    completions = completions,
                    subjects = subjects,
                )
            }
            .filter { includeDone || !it.done }
            .sortedWith(dayComparator())
            .toList()

    fun allItems(
        anchorDate: LocalDate,
        items: List<StudyItem>,
        completions: Map<Pair<String, String>, ItemCompletion>,
        subjects: Map<String, Subject> = emptyMap(),
        subjectFilterId: String? = null,
    ): List<ResolvedStudyOccurrence> =
        activeItemsOf(items)
            .asSequence()
            .filter { subjectFilterId == null || it.subjectId == subjectFilterId }
            .map { item ->
                if (!item.isRecurring) {
                    val parsedDate = item.scheduledDate?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
                    resolveRow(
                        item = item,
                        date = parsedDate,
                        occurrenceKey = ItemCompletion.ONCE,
                        includeCompletion = true,
                        completions = completions,
                        subjects = subjects,
                    )
                } else {
                    val occursOnAnchor = RecurrenceEngine.occursOn(item, anchorDate)
                    val parsedAnchor = item.scheduledDate?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
                    val targetDate = if (occursOnAnchor) anchorDate else parsedAnchor
                    val key = targetDate?.toString().orEmpty()
                    val validOccurrence = targetDate != null && RecurrenceEngine.occursOn(item, targetDate)
                    resolveRow(
                        item = item,
                        date = targetDate,
                        occurrenceKey = if (validOccurrence) key else "",
                        includeCompletion = validOccurrence,
                        completions = completions,
                        subjects = subjects,
                    )
                }
            }
            .sortedWith(
                compareBy<ResolvedStudyOccurrence> { it.done }
                    .thenBy { it.occurrenceDate.isEmpty() }
                    .thenBy { it.occurrenceDate.ifEmpty { "9999-12-31" } }
                    .thenBy { it.item.priority.level }
                    .thenBy { it.item.scheduledTime ?: "99:99" }
                    .thenBy { it.item.sortOrder }
                    .thenBy { it.item.id },
            )
            .toList()

    fun logbookGroups(
        endDate: LocalDate,
        days: Int = 30,
        items: List<StudyItem>,
        completions: Map<Pair<String, String>, ItemCompletion>,
        subjects: Map<String, Subject> = emptyMap(),
        subjectFilterId: String? = null,
        includeUndated: Boolean = true,
    ): List<LogbookGroup> {
        val active = activeItemsOf(items)
        val safeDays = days.coerceAtLeast(0)
        val groups = ArrayList<LogbookGroup>()
        val seen = HashSet<Pair<String, String>>()

        for (offset in 0 until safeDays) {
            val date = endDate.minusDays(offset.toLong())
            val doneRows = ArrayList<ResolvedStudyOccurrence>()
            val snapshot = UniversalPlanEngine.computeDaySnapshot(
                date = date,
                items = active,
                completions = completions,
                subjects = subjects,
            )
            for (row in snapshot.scheduledItems) {
                if (!row.done) continue
                if (subjectFilterId != null && row.item.subjectId != subjectFilterId) continue
                if (seen.add(row.item.id to row.occurrenceKey)) {
                    doneRows += row
                }
            }
            if (doneRows.isNotEmpty()) {
                groups += LogbookGroup(date = date, rows = doneRows.sortedWith(dayComparator()))
            }
        }

        if (includeUndated) {
            val undatedDone = inboxItems(
                items = active,
                completions = completions,
                subjects = subjects,
                subjectFilterId = subjectFilterId,
                includeDone = true,
            ).filter { it.done }
            if (undatedDone.isNotEmpty()) {
                groups += LogbookGroup(date = null, rows = undatedDone)
            }
        }
        return groups
    }

    /**
     * Exact Web overdueCandidates algorithm (C12):
     * - Evaluates unfiltered whole-day capacities across a 7-day window starting at [today].
     * - Lists overdue one-offs first, then today's pending tasks overflowing today's cap.
     * - Suggests the earliest day with enough remaining capacity (day >= 0 for overdue,
     *   day >= 1 for capacity overflow), or null if no day in the next 7 days has room.
     */
    fun overdueAndCapacityCandidates(
        today: LocalDate,
        items: List<StudyItem>,
        completions: Map<Pair<String, String>, ItemCompletion>,
        subjects: Map<String, Subject> = emptyMap(),
        overrides: Map<String, DayOverride> = emptyMap(),
        defaultCapMinutes: Int = DEFAULT_DAILY_CAP_MINUTES,
    ): List<TriageCandidate> {
        val active = activeItemsOf(items)
        val days = (0 until TRIAGE_WINDOW_DAYS).map { offset ->
            UniversalPlanEngine.computeDaySnapshot(
                date = today.plusDays(offset.toLong()),
                items = active,
                completions = completions,
                subjects = subjects,
                dayOverride = overrides[today.plusDays(offset.toLong()).toString()],
                defaultDailyCapMinutes = defaultCapMinutes,
            )
        }
        val todaySnap = days.first()

        val priorityOrder = compareBy<ResolvedStudyOccurrence> { it.item.priority.level }
            .thenBy { it.item.scheduledTime ?: "99:99" }
            .thenBy { it.item.sortOrder }
            .thenBy { it.item.createdAt }
            .thenBy { it.item.id }

        val unassigned = ArrayList<Pair<ResolvedStudyOccurrence, TriageReason>>()

        todaySnap.overdueItems
            .sortedWith(priorityOrder)
            .forEach { unassigned += it to TriageReason.OVERDUE }

        var retained = todaySnap.scheduledItems
            .filter { it.done }
            .sumOf { it.item.estimatedMinutes.coerceAtLeast(0) }
        for (row in todaySnap.scheduledItems.filter { !it.done }.sortedWith(priorityOrder)) {
            val mins = row.item.estimatedMinutes.coerceAtLeast(0)
            if (mins == 0 || retained + mins <= todaySnap.dailyCapMinutes) {
                retained += mins
            } else {
                unassigned += row to TriageReason.CAPACITY
            }
        }

        val room = IntArray(days.size) { i -> days[i].dailyCapMinutes - days[i].plannedMinutes }
        val seen = HashSet<String>()
        val result = ArrayList<TriageCandidate>()
        for ((occ, reason) in unassigned) {
            if (!seen.add(occ.item.id)) continue
            val mins = occ.item.estimatedMinutes.coerceAtLeast(0)
            val chosenIdx = room.indices.firstOrNull { idx ->
                (idx > 0 || reason == TriageReason.OVERDUE) && (mins == 0 || room[idx] >= mins)
            }
            if (chosenIdx != null) {
                room[chosenIdx] -= mins
            }
            result += TriageCandidate(
                occurrence = occ,
                reason = reason,
                suggestedDate = chosenIdx?.let { days[it].date },
            )
        }
        return result
    }

    fun availableMoveScopes(
        item: StudyItem,
        fromDate: LocalDate?,
        toDate: LocalDate,
        completions: Map<Pair<String, String>, ItemCompletion>,
    ): List<RecurrenceEditScope> {
        if (!item.isRecurring) return listOf(RecurrenceEditScope.ALL)
        val anchorDate = item.scheduledDate?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
        val from = fromDate ?: return listOf(RecurrenceEditScope.THIS_ONLY)
        val hasHistoryFrom: (String) -> Boolean = { startIso ->
            completions.values.any { entry ->
                entry.itemId == item.id &&
                    entry.deletedAt == null &&
                    isIsoLocalDate(entry.occurrenceDate) &&
                    entry.occurrenceDate >= startIso
            }
        }
        val canReanchor = RecurrenceEngine.occursOn(
            item.copy(scheduledDate = toDate.toString()),
            toDate,
        )
        return RecurrenceEditScope.entries.filter { scope ->
            when (scope) {
                RecurrenceEditScope.THIS_ONLY -> true
                RecurrenceEditScope.ALL -> canReanchor && !hasHistoryFrom("")
                RecurrenceEditScope.THIS_AND_FUTURE -> {
                    canReanchor &&
                        !hasHistoryFrom(from.toString()) &&
                        (from == anchorDate || toDate.isAfter(from))
                }
            }
        }
    }

    fun isIsoLocalDate(value: String): Boolean =
        value.length == 10 && runCatching { LocalDate.parse(value) }.isSuccess

    fun daysBetween(from: LocalDate, to: LocalDate): Int =
        ChronoUnit.DAYS.between(from, to).toInt()
}
