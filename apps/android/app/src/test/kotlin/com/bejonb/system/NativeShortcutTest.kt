package com.bejonb.system

import com.bejonb.domain.engine.NextActionSelector
import com.bejonb.domain.engine.ResolvedStudyOccurrence
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.TaskPriority
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.LocalDate
import java.time.LocalTime

/**
 * Unit regression tests for A11 / B23 / D22 quick-tile and widget selection logic.
 */
class NativeShortcutTest {

    @Test
    fun `next action picks pending occurrence matching today date and excludes completed`() {
        val today = LocalDate.of(2026, 12, 28)
        val doneItem = ResolvedStudyOccurrence(
            item = StudyItem(
                id = "t-done",
                title = "انجام‌شده",
                subjectId = null,
                scheduledDate = today.toString(),
                priority = TaskPriority.P1,
                estimatedMinutes = 30,
            ),
            subject = null,
            occurrenceDate = today.toString(),
            occurrenceKey = ItemCompletion.ONCE,
            done = true,
            actualMinutes = 30,
        )
        val pendingItem = ResolvedStudyOccurrence(
            item = StudyItem(
                id = "t-open",
                title = "مطالعه فیزیک",
                subjectId = null,
                scheduledDate = today.toString(),
                priority = TaskPriority.P2,
                estimatedMinutes = 25,
            ),
            subject = null,
            occurrenceDate = today.toString(),
            occurrenceKey = ItemCompletion.ONCE,
            done = false,
            actualMinutes = 0,
        )

        val picked = NextActionSelector.select(
            candidates = listOf(doneItem, pendingItem),
            selectedDate = today,
            today = today,
            nowTime = LocalTime.of(9, 0),
        )
        assertEquals("t-open", picked?.item?.id)
        assertEquals(ItemCompletion.ONCE, picked?.occurrenceKey)
    }

    @Test
    fun `next action returns null when all tasks are completed`() {
        val today = LocalDate.of(2026, 12, 28)
        val doneOnly = ResolvedStudyOccurrence(
            item = StudyItem(
                id = "t-done",
                title = "تمام‌شده",
                subjectId = null,
                scheduledDate = today.toString(),
            ),
            subject = null,
            occurrenceDate = today.toString(),
            occurrenceKey = ItemCompletion.ONCE,
            done = true,
            actualMinutes = 20,
        )
        val picked = NextActionSelector.select(
            candidates = listOf(doneOnly),
            selectedDate = today,
            today = today,
            nowTime = LocalTime.of(10, 0),
        )
        assertNull(picked)
    }

    @Test
    fun `recurring occurrences keep distinct date occurrence keys`() {
        val day1 = "2026-12-28"
        val day2 = "2026-12-29"
        val occ1 = ResolvedStudyOccurrence(
            item = StudyItem(id = "rec-1", title = "ورزش", subjectId = null, scheduledDate = day1),
            subject = null,
            occurrenceDate = day1,
            occurrenceKey = day1,
            done = false,
            actualMinutes = 0,
        )
        val occ2 = occ1.copy(occurrenceDate = day2, occurrenceKey = day2)
        assertEquals(day1, occ1.occurrenceKey)
        assertEquals(day2, occ2.occurrenceKey)
    }
}
