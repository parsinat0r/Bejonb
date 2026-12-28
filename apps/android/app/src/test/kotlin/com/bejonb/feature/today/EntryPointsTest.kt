package com.bejonb.feature.today

import com.bejonb.resolveFabDraftDate
import com.bejonb.resolveFabDraftDateOrNull
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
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
    fun `fab uses today selected date on today tab`() {
        assertEquals(picked, resolveFabDraftDate(0, picked, today, today, actualToday = today))
    }

    @Test
    fun `fab uses actual local today on analytics tab even when today tab is shifted`() {
        assertEquals(today, resolveFabDraftDate(3, picked, picked, picked, actualToday = today))
    }

    @Test
    fun `fab returns null draft date when on Plan inbox section`() {
        assertNull(
            resolveFabDraftDateOrNull(
                page = 2,
                todayDate = today,
                calendarDate = today,
                planDate = picked,
                actualToday = today,
                planIsInbox = true,
            ),
        )
        assertEquals(
            picked,
            resolveFabDraftDateOrNull(
                page = 2,
                todayDate = today,
                calendarDate = today,
                planDate = picked,
                actualToday = today,
                planIsInbox = false,
            ),
        )
    }
}
