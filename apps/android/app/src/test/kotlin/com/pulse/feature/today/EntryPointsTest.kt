package com.pulse.feature.today

import com.pulse.resolveFabDraftDate
import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate

class EntryPointsTest {
    private val today = LocalDate.of(2026, 12, 27)
    private val picked = LocalDate.of(2026, 12, 28)

    @Test
    fun `fab uses selected date on calendar instead of today`() {
        assertEquals(picked, resolveFabDraftDate(1, today, picked, today))
    }

    @Test
    fun `fab uses selected date on plan`() {
        assertEquals(picked, resolveFabDraftDate(2, today, today, picked))
    }

    @Test
    fun `fab falls back to today selected date`() {
        assertEquals(picked, resolveFabDraftDate(0, picked, today, today))
        assertEquals(picked, resolveFabDraftDate(3, picked, today, today))
    }
}
