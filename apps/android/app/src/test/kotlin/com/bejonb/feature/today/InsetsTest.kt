package com.bejonb.feature.today

import com.bejonb.ui.designsystem.bejonbBottomContentInsetDp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class InsetsTest {
    @Test
    fun `paused mini bar reserves extra space above dock so last rows stay reachable`() {
        val base = bejonbBottomContentInsetDp(showDock = true, showMiniBar = false, showMessage = false)
        val withMini = bejonbBottomContentInsetDp(showDock = true, showMiniBar = true, showMessage = false)
        val withMessage = bejonbBottomContentInsetDp(showDock = true, showMiniBar = true, showMessage = true)
        assertTrue(withMini >= base + 64)
        assertTrue(withMessage > withMini)
        assertEquals(base, bejonbBottomContentInsetDp(showDock = true, showMiniBar = false, showMessage = false))
    }
}
