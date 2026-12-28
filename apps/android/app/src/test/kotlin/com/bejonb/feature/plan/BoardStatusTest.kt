package com.bejonb.feature.plan

import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.StudyItemStatus
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Pure regression tests for A01 / B01 / D05 canonical status transitions.
 */
class BoardStatusTest {

    @Test
    fun `advancing non-recurring status cycles TODO to IN_PROGRESS to DONE to TODO`() {
        assertEquals(StudyItemStatus.IN_PROGRESS, StudyItemStatus.TODO.nextBoardStatus())
        assertEquals(StudyItemStatus.DONE, StudyItemStatus.IN_PROGRESS.nextBoardStatus())
        assertEquals(StudyItemStatus.TODO, StudyItemStatus.DONE.nextBoardStatus())
    }

    @Test
    fun `canonical toggle preserves IN_PROGRESS when completed is false`() {
        assertEquals(
            StudyItemStatus.IN_PROGRESS,
            resolveItemStatusAfterCompletionToggle(
                currentStatus = StudyItemStatus.IN_PROGRESS,
                completed = false,
            ),
        )
        assertEquals(
            StudyItemStatus.TODO,
            resolveItemStatusAfterCompletionToggle(
                currentStatus = StudyItemStatus.DONE,
                completed = false,
            ),
        )
        assertEquals(
            StudyItemStatus.DONE,
            resolveItemStatusAfterCompletionToggle(
                currentStatus = StudyItemStatus.IN_PROGRESS,
                completed = true,
            ),
        )
        assertEquals(
            StudyItemStatus.DONE,
            resolveItemStatusAfterCompletionToggle(
                currentStatus = StudyItemStatus.TODO,
                completed = true,
            ),
        )
    }

    @Test
    fun `canonical completion key for non-recurring item is always ONCE`() {
        val dated = StudyItem(
            id = "task-dated",
            title = "مطالعه",
            subjectId = null,
            scheduledDate = "2026-12-27",
        )
        val inbox = StudyItem(
            id = "task-inbox",
            title = "بی‌تاریخ",
            subjectId = null,
            scheduledDate = null,
        )
        assertEquals(ItemCompletion.ONCE, canonicalCompletionKeyFor(dated, "2026-12-27"))
        assertEquals(ItemCompletion.ONCE, canonicalCompletionKeyFor(inbox, null))
    }

    @Test
    fun `completedAt is preserved when updating already done completion with extra minutes`() {
        val existing = ItemCompletion(
            itemId = "t1",
            occurrenceDate = ItemCompletion.ONCE,
            done = true,
            actualMinutes = 25,
            completedAt = 1_700_000_000_000L,
            updatedAt = 1_700_000_000_000L,
        )
        val next = buildUpdatedCompletion(
            previous = existing,
            itemId = "t1",
            occurrenceKey = ItemCompletion.ONCE,
            completed = true,
            addedMinutes = 15,
            nowMs = 1_700_000_060_000L,
        )
        assertTrue(next.done)
        assertEquals(40, next.actualMinutes)
        assertEquals(1_700_000_000_000L, next.completedAt)
    }

    @Test
    fun `uncompleting clears completedAt but keeps actualMinutes`() {
        val existing = ItemCompletion(
            itemId = "t1",
            occurrenceDate = ItemCompletion.ONCE,
            done = true,
            actualMinutes = 30,
            completedAt = 1_700_000_000_000L,
            updatedAt = 1_700_000_000_000L,
        )
        val next = buildUpdatedCompletion(
            previous = existing,
            itemId = "t1",
            occurrenceKey = ItemCompletion.ONCE,
            completed = false,
            addedMinutes = 0,
            nowMs = 1_700_000_060_000L,
        )
        assertFalse(next.done)
        assertEquals(30, next.actualMinutes)
        assertNull(next.completedAt)
    }
}
