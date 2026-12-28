package com.bejonb.system

/** Canonical decision when the user asks to launch a focus timer while one may already be active (A05). */
enum class FocusStartDecision {
    START_NEW,
    OPEN_EXISTING,
    CONFIRM_REPLACE,
}

object FocusStartGuard {
    fun resolve(
        activeRunning: Boolean,
        activeItemId: String?,
        activeOccurrenceKey: String?,
        requestedItemId: String?,
        requestedOccurrenceKey: String?,
    ): FocusStartDecision {
        if (!activeRunning) return FocusStartDecision.START_NEW
        val sameTarget = activeItemId == requestedItemId && activeOccurrenceKey == requestedOccurrenceKey
        return if (sameTarget) {
            FocusStartDecision.OPEN_EXISTING
        } else {
            FocusStartDecision.CONFIRM_REPLACE
        }
    }
}
