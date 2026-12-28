package com.bejonb.domain.engine

import com.bejonb.domain.date.JalaliCalendar
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.StudyPlan
import com.bejonb.domain.model.StudySession
import com.bejonb.domain.model.Subject
import com.bejonb.domain.model.TaskPriority
import com.bejonb.domain.text.toPersianDigits
import com.bejonb.domain.text.toPersianDuration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

enum class StudyStoryMeasure(val labelFa: String) {
    FOCUS_LOGGED("تمرکز ثبت‌شده"),
    TASK_TIME("زمان وظایف انجام‌شده"),
}

data class StudyStoryData(
    val localDate: String,
    val jalaliDateText: String,
    val dayNumber: Int?,
    val totalPlanDays: Int,
    val phaseTitle: String,
    val completedMinutes: Int,
    val plannedMinutes: Int,
    val focusMinutesToday: Int,
    val measure: StudyStoryMeasure,
    val completedTasks: Int,
    val totalTasks: Int,
    val isFloorComplete: Boolean,
    val dayProgressPercent: Int?,
    val activeDaysCount: Int,
    val activeDaysWindowStart: String,
    val activeDaysWindowEnd: String,
    val overallCompletedTasks: Int,
    val overallTotalTasks: Int,
    val overallProgressPercent: Int?,
    val overallCompletedMinutes: Int = 0,
    val overallPlannedMinutes: Int = 0,
    val topSubjects: List<Pair<String, Int>> = emptyList(),
    val accessibleDescription: String = "",
) {
    val displayedStudyMinutes: Int
        get() = maxOf(completedMinutes, focusMinutesToday)

    val measureLabelFa: String
        get() = measure.labelFa

    /** Completed estimates / planned estimates; zero denominator stays a neutral track. */
    val dayFraction: Float
        get() = if (plannedMinutes > 0) {
            (completedMinutes.toFloat() / plannedMinutes).coerceIn(0f, 1f)
        } else {
            0f
        }
}

object StudyStoryEngine {
    fun build(
        date: LocalDate,
        items: List<StudyItem>,
        completions: Map<Pair<String, String>, ItemCompletion>,
        sessions: List<StudySession>,
        subjects: List<Subject>,
        plan: StudyPlan? = null,
        dayNumber: Int? = null,
        totalPlanDays: Int? = null,
        phaseTitle: String? = null,
        zoneId: ZoneId = ZoneId.systemDefault(),
    ): StudyStoryData {
        val activeItems = items.filter { it.deletedAt == null && !it.isArchived }
        val activeSubjects = subjects.filter { it.deletedAt == null && !it.isArchived }
        val subjectMap = activeSubjects.associateBy { it.id }
        val dateIso = date.toString()

        val snapshot = UniversalPlanEngine.computeDaySnapshot(
            date = date,
            items = activeItems,
            completions = completions,
            subjects = subjectMap,
            defaultDailyCapMinutes = plan?.dailyCapMinutes ?: 240,
        )
        val scheduled = snapshot.scheduledItems
        val plannedMinutes = scheduled.sumOf { it.item.estimatedMinutes.coerceAtLeast(0) }
        val completedMinutes = scheduled
            .filter { it.done }
            .sumOf { it.item.estimatedMinutes.coerceAtLeast(0) }
        val focusMinutesToday = sessions
            .filter { it.deletedAt == null && it.localDate == dateIso && it.durationMinutes > 0 }
            .sumOf { it.durationMinutes }
        val measure = if (focusMinutesToday > 0 && focusMinutesToday >= completedMinutes) {
            StudyStoryMeasure.FOCUS_LOGGED
        } else {
            StudyStoryMeasure.TASK_TIME
        }

        val completedTasks = scheduled.count { it.done }
        val totalTasks = scheduled.size
        val floor = scheduled.filter { it.item.priority == TaskPriority.P1 }
        val isFloorComplete = floor.isNotEmpty() && floor.all { it.done }

        val windowStart = date.minusDays(6)
        val windowEnd = date
        val activeDates = mutableSetOf<String>()
        for (s in sessions) {
            if (s.deletedAt != null || s.durationMinutes <= 0) continue
            val d = runCatching { LocalDate.parse(s.localDate) }.getOrNull() ?: continue
            if (!d.isBefore(windowStart) && !d.isAfter(windowEnd)) activeDates.add(s.localDate)
        }
        for (c in completions.values) {
            if (c.deletedAt != null || !c.done) continue
            val d = if (c.occurrenceDate == ItemCompletion.ONCE) {
                c.completedAt?.let { Instant.ofEpochMilli(it).atZone(zoneId).toLocalDate() }
            } else {
                runCatching { LocalDate.parse(c.occurrenceDate) }.getOrNull()
            } ?: continue
            if (!d.isBefore(windowStart) && !d.isAfter(windowEnd)) activeDates.add(d.toString())
        }
        val activeDaysCount = activeDates.size

        val subjectNames = subjects
            .filter { it.deletedAt == null }
            .associate { it.id to it.name }
        val totals = LinkedHashMap<String, Int>()
        for (occ in scheduled.filter { it.done }) {
            val mins = occ.item.estimatedMinutes.coerceAtLeast(0)
            if (mins <= 0) continue
            val name = occ.item.subjectId?.let { subjectNames[it] } ?: "عمومی"
            totals[name] = (totals[name] ?: 0) + mins
        }
        val topSubjects = totals.entries
            .filter { it.value > 0 }
            .sortedByDescending { it.value }
            .take(3)
            .map { it.key to it.value }

        val dayProgressPercent = if (plannedMinutes > 0) {
            ((completedMinutes.toLong() * 100L) / plannedMinutes).toInt().coerceIn(0, 100)
        } else {
            null
        }

        val subjectTotals = UniversalPlanEngine.computeSubjectStats(
            items = activeItems,
            completions = completions,
            sessions = emptyList(),
            subjects = activeSubjects,
        )
        val overallCompleted = subjectTotals.sumOf { it.completedTasks }
        val overallTotal = subjectTotals.sumOf { it.totalTasks }
        val overallCompletedMinutes = subjectTotals.sumOf { it.completedMinutes }
        val overallPlannedMinutes = subjectTotals.sumOf { it.totalMinutes }
        val overallProgressPercent = if (overallTotal > 0) {
            ((overallCompleted.toLong() * 100L) / overallTotal).toInt().coerceIn(0, 100)
        } else {
            null
        }

        val start = plan?.let { runCatching { LocalDate.parse(it.startDate) }.getOrNull() }
        val end = plan?.let { runCatching { LocalDate.parse(it.endDate) }.getOrNull() }
        val computedTotalDays = if (start != null && end != null) {
            (java.time.temporal.ChronoUnit.DAYS.between(start, end).toInt().coerceAtLeast(0) + 1)
        } else {
            0
        }
        val computedDayNumber = if (start != null && end != null) {
            val idx = java.time.temporal.ChronoUnit.DAYS.between(start, date).toInt() + 1
            if (idx in 1..computedTotalDays) idx else null
        } else {
            null
        }
        val resolvedTotalDays = totalPlanDays ?: computedTotalDays
        val resolvedDayNumber = dayNumber ?: computedDayNumber
        val resolvedPhase = if (plannedMinutes > 0) {
            phaseTitle?.trim()?.takeIf { it.isNotEmpty() } ?: plan?.title?.trim()?.takeIf { it.isNotEmpty() } ?: "برنامه روز"
        } else {
            "بدون برنامه"
        }
        val jalaliDateText = JalaliCalendar.fromLocalDate(date).formatLongPersian()

        val accessible = buildString {
            append("کارت امروزِ بجنب برای $jalaliDateText. ")
            append("${measure.labelFa}: ${displayedDuration(displayedMinutes(completedMinutes, focusMinutesToday))}. ")
            if (completedMinutes > 0 && focusMinutesToday > 0) {
                if (measure == StudyStoryMeasure.FOCUS_LOGGED) {
                    append("زمان وظایف انجام‌شده: ${displayedDuration(completedMinutes)}. ")
                } else {
                    append("تمرکز ثبت‌شده: ${displayedDuration(focusMinutesToday)}. ")
                }
            }
            if (dayProgressPercent != null) {
                append(
                    "وظایف روز: ${completedTasks.toPersianDigits()} از ${totalTasks.toPersianDigits()} " +
                        "(${dayProgressPercent.toPersianDigits()}٪ انجام شده). ",
                )
            } else {
                append("بدون برنامه ثبت‌شده برای این روز. ")
            }
            append("روزهای فعال (۷ روز تا $jalaliDateText): ${activeDaysCount.toPersianDigits()}. ")
            if (overallProgressPercent != null) {
                append(
                    "پیشرفت کل همهٔ گروه‌ها: ${overallCompleted.toPersianDigits()} از ${overallTotal.toPersianDigits()} " +
                        "(${overallProgressPercent.toPersianDigits()}٪). ",
                )
            } else {
                append("پیشرفت کل همهٔ گروه‌ها: —. ")
            }
            if (topSubjects.isNotEmpty()) {
                append("گروه‌های برتر: ")
                append(topSubjects.joinToString("، ") { (name, mins) -> "$name ${displayedDuration(mins)}" })
                append(".")
            }
        }.trim()

        return StudyStoryData(
            localDate = dateIso,
            jalaliDateText = jalaliDateText,
            dayNumber = resolvedDayNumber,
            totalPlanDays = resolvedTotalDays,
            phaseTitle = resolvedPhase,
            completedMinutes = completedMinutes,
            plannedMinutes = plannedMinutes,
            focusMinutesToday = focusMinutesToday,
            measure = measure,
            completedTasks = completedTasks,
            totalTasks = totalTasks,
            isFloorComplete = isFloorComplete,
            dayProgressPercent = dayProgressPercent,
            activeDaysCount = activeDaysCount,
            activeDaysWindowStart = windowStart.toString(),
            activeDaysWindowEnd = windowEnd.toString(),
            overallCompletedTasks = overallCompleted,
            overallTotalTasks = overallTotal,
            overallProgressPercent = overallProgressPercent,
            overallCompletedMinutes = overallCompletedMinutes,
            overallPlannedMinutes = overallPlannedMinutes,
            topSubjects = topSubjects,
            accessibleDescription = accessible,
        )
    }

    private fun displayedMinutes(completed: Int, focus: Int) = maxOf(completed, focus)

    private fun displayedDuration(minutes: Int): String = minutes.toPersianDuration()
}
