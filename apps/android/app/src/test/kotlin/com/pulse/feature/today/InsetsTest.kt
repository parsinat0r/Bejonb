package com.pulse.feature.today

import com.pulse.ui.designsystem.pulseBottomContentInsetDp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class InsetsTest {
    @Test
    fun `paused mini bar reserves extra space above dock so last rows stay reachable`() {
        val base = pulseBottomContentInsetDp(showDock = true, showMiniBar = false, showMessage = false)
        val withMini = pulseBottomContentInsetDp(showDock = true, showMiniBar = true, showMessage = false)
        val withMessage = pulseBottomContentInsetDp(showDock = true, showMiniBar = true, showMessage = true)
        assertTrue(withMini >= base + 64)
        assertTrue(withMessage > withMini)
        assertEquals(base, pulseBottomContentInsetDp(showDock = true, showMiniBar = false, showMessage = false))
    }
}
