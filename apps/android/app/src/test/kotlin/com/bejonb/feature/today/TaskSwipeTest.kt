package com.bejonb.feature.today

import com.bejonb.ui.designsystem.SWIPE_THRESHOLD_DP
import com.bejonb.ui.designsystem.SwipeDecision
import com.bejonb.ui.designsystem.resolveSwipeDecision
import org.junit.Assert.assertEquals
import org.junit.Test

class TaskSwipeTest {

    @Test
    fun `canonical swipe threshold is 88dp`() {
        assertEquals(88, SWIPE_THRESHOLD_DP)
    }

    @Test
    fun `resolveSwipeDecision respects physical left and right threshold`() {
        val threshold = 88f * 2.75f // e.g. Redmi Note 9 Pro @ 440dpi
        assertEquals(SwipeDecision.NONE, resolveSwipeDecision(0f, threshold))
        assertEquals(SwipeDecision.NONE, resolveSwipeDecision(threshold - 1f, threshold))
        assertEquals(SwipeDecision.NONE, resolveSwipeDecision(-(threshold - 1f), threshold))
        assertEquals(SwipeDecision.RIGHT, resolveSwipeDecision(threshold, threshold))
        assertEquals(SwipeDecision.RIGHT, resolveSwipeDecision(threshold + 20f, threshold))
        assertEquals(SwipeDecision.LEFT, resolveSwipeDecision(-threshold, threshold))
        assertEquals(SwipeDecision.LEFT, resolveSwipeDecision(-(threshold + 20f), threshold))
    }
}
