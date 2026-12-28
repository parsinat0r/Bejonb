package com.bejonb.feature.plan

import com.bejonb.domain.engine.RecurrenceEngine
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.StudyItemStatus

/** Next status in the board cycle: TODO -> IN_PROGRESS -> DONE -> TODO. */
fun StudyItemStatus.nextBoardStatus(): StudyItemStatus = when (this) {
    StudyItemStatus.TODO -> StudyItemStatus.IN_PROGRESS
    StudyItemStatus.IN_PROGRESS -> StudyItemStatus.DONE
    StudyItemStatus.DONE -> StudyItemStatus.TODO
}

/**
 * Resolves the canonical [StudyItemStatus] after toggling completion for a non-recurring item.
 * Never reverts [StudyItemStatus.IN_PROGRESS] back to [StudyItemStatus.TODO] when `completed == false`.
 */
fun resolveItemStatusAfterCompletionToggle(
    currentStatus: StudyItemStatus,
    completed: Boolean,
): StudyItemStatus = when {
    completed -> StudyItemStatus.DONE
    currentStatus == StudyItemStatus.DONE -> StudyItemStatus.TODO
    else -> currentStatus
}

/** Returns the canonical occurrence key for completion storage. */
fun canonicalCompletionKeyFor(item: StudyItem, occurrenceDate: String?): String =
    if (item.isRecurring && !occurrenceDate.isNullOrBlank()) {
        occurrenceDate
    } else {
        ItemCompletion.ONCE
    }

/**
 * Builds the updated [ItemCompletion] preserving `actualMinutes` and keeping an existing
 * `completedAt` timestamp when already completed.
 */
fun buildUpdatedCompletion(
    previous: ItemCompletion?,
    itemId: String,
    occurrenceKey: String,
    completed: Boolean,
    addedMinutes: Int,
    nowMs: Long,
): ItemCompletion {
    val totalMinutes = ((previous?.actualMinutes ?: 0) + addedMinutes).takeIf { it > 0 }
    val nextCompletedAt = when {
        completed -> previous?.completedAt ?: nowMs
        else -> null
    }
    return ItemCompletion(
        itemId = itemId,
        occurrenceDate = occurrenceKey,
        done = completed,
        actualMinutes = totalMinutes,
        completedAt = nextCompletedAt,
        updatedAt = nowMs,
        deletedAt = null,
    )
}
