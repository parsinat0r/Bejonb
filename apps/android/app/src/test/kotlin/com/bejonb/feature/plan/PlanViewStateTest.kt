package com.bejonb.feature.plan

import com.bejonb.domain.engine.PlanTimeframe
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.LocalDate

class PlanViewStateTest {

    @Test
    fun `restore preserves valid date, timeframe, mode, and subject filter`() {
        val snap = PlanViewStateSnapshot(
            selectedDateIso = "2026-12-28",
            timeframeName = PlanTimeframe.MONTH.name,
            viewModeName = PlanViewMode.KANBAN.name,
            selectedSubjectId = "math",
        )
        val restored = snap.restore(LocalDate.of(2026, 12, 27), reviewBoxEnabled = true)
        assertEquals(LocalDate.of(2026, 12, 28), restored.selectedDate)
        assertEquals(PlanTimeframe.MONTH, restored.timeframe)
        assertEquals(PlanViewMode.KANBAN, restored.viewMode)
        assertEquals("math", restored.selectedSubjectId)
    }

    @Test
    fun `restore falls back from REVIEW to LIST when review box is disabled`() {
        val snap = PlanViewStateSnapshot(
            selectedDateIso = "bad-date",
            timeframeName = "UNKNOWN",
            viewModeName = PlanViewMode.REVIEW.name,
            selectedSubjectId = null,
        )
        val fallback = LocalDate.of(2026, 12, 27)
        val restored = snap.restore(fallback, reviewBoxEnabled = false)
        assertEquals(fallback, restored.selectedDate)
        assertEquals(PlanTimeframe.WEEK, restored.timeframe)
        assertEquals(PlanViewMode.LIST, restored.viewMode)
        assertNull(restored.selectedSubjectId)
    }
}
