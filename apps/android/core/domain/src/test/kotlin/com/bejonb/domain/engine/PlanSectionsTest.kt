package com.bejonb.domain.engine

import com.bejonb.domain.model.DayOverride
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.RecurrenceRule
import com.bejonb.domain.model.RecurrenceType
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.TaskPriority
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class PlanSectionsTest {
    private val today = LocalDate.of(2026, 12, 24)

    @Test
    fun `upcomingDays deduplicates rows, filters group, and preserves unfiltered capacity`() {
        val bio = StudyItem(id = "b1", title = "زیست", scheduledDate = "2026-12-25", subjectId = "bio", estimatedMinutes = 30)
        val math = StudyItem(id = "m1", title = "ریاضی", scheduledDate = "2026-12-25", subjectId = "math", estimatedMinutes = 45)
        val undated = StudyItem(id = "u1", title = "بدون تاریخ", scheduledDate = null, subjectId = "bio", estimatedMinutes = 20)
        val deleted = StudyItem(id = "d1", title = "حذف‌شده", scheduledDate = "2026-12-25", deletedAt = 100L)
        val repeat = StudyItem(
            id = "r1",
            title = "مرور روزانه",
            scheduledDate = "2026-12-24",
            estimatedMinutes = 15,
            recurrence = RecurrenceRule(
                type = RecurrenceType.DAILY,
                endDate = "2026-12-26",
                skippedDates = setOf("2026-12-25"),
            ),
        )

        val items = listOf(bio, math, undated, deleted, repeat)
        val days = PlanSections.upcomingDays(
            startDate = LocalDate.of(2026, 12, 25),
            count = 7,
            items = items,
            completions = emptyMap(),
        )
        assertEquals(7, days.size)
        assertEquals(listOf("b1", "m1"), days[0].rows.map { it.item.id })
        assertEquals(75, days[0].plannedMinutes)
        assertEquals(listOf("r1"), days[1].rows.map { it.item.id })
        assertTrue(days[2].rows.isEmpty())

        // Filtering by bio keeps unfiltered day capacity at 75 minutes.
        val filtered = PlanSections.upcomingDays(
            startDate = LocalDate.of(2026, 12, 25),
            count = 7,
            items = items,
            completions = emptyMap(),
            subjectFilterId = "bio",
        )
        assertEquals(listOf("b1"), filtered[0].rows.map { it.item.id })
        assertEquals(75, filtered[0].plannedMinutes)

        assertEquals(listOf("u1"), PlanSections.inboxItems(items, emptyMap()).map { it.item.id })
        assertTrue(PlanSections.inboxItems(items, emptyMap(), subjectFilterId = "math").isEmpty())
    }

    @Test
    fun `logbookGroups returns descending done occurrences and undated done once on initial page`() {
        val doneOnce = StudyItem(id = "o1", title = "انجام‌شده", scheduledDate = "2026-12-23")
        val doneUndated = StudyItem(id = "u2", title = "صندوق تمام‌شده", scheduledDate = null)
        val series = StudyItem(
            id = "s1",
            title = "تکرار",
            scheduledDate = "2026-12-20",
            recurrence = RecurrenceRule(type = RecurrenceType.DAILY),
        )
        val items = listOf(doneOnce, doneUndated, series)
        val completions = mapOf(
            ("o1" to ItemCompletion.ONCE) to ItemCompletion("o1", ItemCompletion.ONCE, done = true, actualMinutes = 20),
            ("u2" to ItemCompletion.ONCE) to ItemCompletion("u2", ItemCompletion.ONCE, done = true, actualMinutes = 10),
            ("s1" to "2026-12-22") to ItemCompletion("s1", "2026-12-22", done = true, actualMinutes = 15),
        )

        val groups = PlanSections.logbookGroups(today, 30, items, completions, includeUndated = true)
        assertEquals(listOf(LocalDate.of(2026, 12, 23), LocalDate.of(2026, 12, 22), null), groups.map { it.date })
        assertEquals(listOf("o1"), groups[0].rows.map { it.item.id })
        assertEquals(listOf("s1"), groups[1].rows.map { it.item.id })
        assertEquals(listOf("u2"), groups[2].rows.map { it.item.id })

        val older = PlanSections.logbookGroups(LocalDate.of(2026, 11, 23), 30, items, completions, includeUndated = false)
        assertTrue(older.isEmpty())
    }

    @Test
    fun `overdueAndCapacityCandidates separates overdue from overflow and marks unmovable`() {
        val overdue = StudyItem(
            id = "ov1",
            title = "عقب‌افتاده",
            scheduledDate = "2026-12-23",
            estimatedMinutes = 30,
            priority = TaskPriority.P1,
        )
        val fitToday = StudyItem(
            id = "t1",
            title = "ضروری امروز",
            scheduledDate = "2026-12-24",
            estimatedMinutes = 60,
            priority = TaskPriority.P1,
        )
        val overflow = StudyItem(
            id = "t2",
            title = "اضافه ظرفیت",
            scheduledDate = "2026-12-24",
            estimatedMinutes = 60,
            priority = TaskPriority.P3,
        )
        val hugeUnmovable = StudyItem(
            id = "t3",
            title = "خیلی طولانی",
            scheduledDate = "2026-12-24",
            estimatedMinutes = 300,
            priority = TaskPriority.P4,
        )
        val overrides = mapOf(
            "2026-12-24" to DayOverride(localDate = "2026-12-24", customCapMinutes = 60, updatedAt = 0L),
        )
        val candidates = PlanSections.overdueAndCapacityCandidates(
            today = today,
            items = listOf(overdue, fitToday, overflow, hugeUnmovable),
            completions = emptyMap(),
            overrides = overrides,
            defaultCapMinutes = 120,
        )

        val ov = candidates.first { it.occurrence.item.id == "ov1" }
        assertEquals(TriageReason.OVERDUE, ov.reason)
        assertEquals(LocalDate.of(2026, 12, 25), ov.suggestedDate) // today is full (420 > 60)

        val cap = candidates.first { it.occurrence.item.id == "t2" }
        assertEquals(TriageReason.CAPACITY, cap.reason)
        assertEquals(LocalDate.of(2026, 12, 25), cap.suggestedDate) // 120 - 30 = 90 >= 60

        val big = candidates.first { it.occurrence.item.id == "t3" }
        assertEquals(TriageReason.CAPACITY, big.reason)
        assertNull(big.suggestedDate) // 300 > 120 for every day in window
    }

    @Test
    fun `availableMoveScopes blocks re-anchoring ALL when completion history exists and validates weekdays`() {
        val weekdays = StudyItem(
            id = "w1",
            title = "روزهای کاری",
            scheduledDate = "2026-12-26", // Saturday
            recurrence = RecurrenceRule(type = RecurrenceType.WEEKDAYS),
        )
        val thursday = LocalDate.of(2026, 12, 31)
        assertEquals(
            listOf(RecurrenceEditScope.THIS_ONLY),
            PlanSections.availableMoveScopes(weekdays, LocalDate.of(2026, 12, 26), thursday, emptyMap()),
        )

        val sunday = LocalDate.of(2026, 12, 27)
        val withPastCompletion = mapOf(
            ("w1" to "2026-12-26") to ItemCompletion("w1", "2026-12-26", done = true),
        )
        val allowed = PlanSections.availableMoveScopes(weekdays, sunday, LocalDate.of(2026, 12, 28), withPastCompletion)
        assertFalse(RecurrenceEditScope.ALL in allowed)
        assertTrue(RecurrenceEditScope.THIS_ONLY in allowed)
        assertTrue(RecurrenceEditScope.THIS_AND_FUTURE in allowed)
    }

    @Test
    fun `shiftJalaliMonthClamped clamps Esfand 30 to 29 on non-leap year`() {
        // 1403-12-30 (leap year) -> +12 months -> 1404-12-29 (non-leap year)
        val leapEsfand30 = com.bejonb.domain.date.JalaliCalendar.toLocalDate(1403, 12, 30)
        val nextYear = PlanSections.shiftJalaliMonthClamped(leapEsfand30, 12)
        val j = com.bejonb.domain.date.JalaliCalendar.fromLocalDate(nextYear)
        assertEquals(1404, j.year)
        assertEquals(12, j.month)
        assertEquals(29, j.day)
    }
}
