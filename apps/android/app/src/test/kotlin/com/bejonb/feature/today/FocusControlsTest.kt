package com.bejonb.feature.today

import com.bejonb.system.FocusStartDecision
import com.bejonb.system.FocusStartGuard
import org.junit.Assert.assertEquals
import org.junit.Test

class FocusControlsTest {

    @Test
    fun `idle timer allows starting any linked or direct session`() {
        assertEquals(
            FocusStartDecision.START_NEW,
            FocusStartGuard.resolve(false, null, null, "item-1", "2026-12-28"),
        )
        assertEquals(
            FocusStartDecision.START_NEW,
            FocusStartGuard.resolve(false, "item-1", "2026-12-28", null, null),
        )
    }

    @Test
    fun `active session with same linked occurrence opens existing instead of restarting`() {
        assertEquals(
            FocusStartDecision.OPEN_EXISTING,
            FocusStartGuard.resolve(true, "item-1", "2026-12-28", "item-1", "2026-12-28"),
        )
        assertEquals(
            FocusStartDecision.OPEN_EXISTING,
            FocusStartGuard.resolve(true, null, null, null, null),
        )
    }

    @Test
    fun `active session with different item or occurrence requires replace confirmation`() {
        assertEquals(
            FocusStartDecision.CONFIRM_REPLACE,
            FocusStartGuard.resolve(true, "item-1", "2026-12-28", "item-2", "2026-12-28"),
        )
        assertEquals(
            FocusStartDecision.CONFIRM_REPLACE,
            FocusStartGuard.resolve(true, "item-1", "2026-12-27", "item-1", "2026-12-28"),
        )
        assertEquals(
            FocusStartDecision.CONFIRM_REPLACE,
            FocusStartGuard.resolve(true, "item-1", "2026-12-28", null, null),
        )
    }
}
