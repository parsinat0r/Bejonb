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

    @Test
    fun `restore validates section and clamps upcomingStart and logbookEnd bounds`() {
        val today = LocalDate.of(2026, 12, 27)
        val snap = PlanViewStateSnapshot(
            selectedDateIso = "2026-12-27",
            timeframeName = PlanTimeframe.TODAY.name,
            viewModeName = PlanViewMode.LIST.name,
            selectedSubjectId = null,
            sectionName = "UPCOMING",
            upcomingStartIso = "2026-12-20", // before tomorrow -> clamp to Dec 28
            logbookEndIso = "2027-01-10", // after today -> clamp to Dec 27
        )
        val restored = snap.restore(today, reviewBoxEnabled = false)
        assertEquals(com.bejonb.domain.engine.PlanSection.UPCOMING, restored.section)
        assertEquals(LocalDate.of(2026, 12, 28), restored.upcomingStart)
        assertEquals(today, restored.logbookEnd)
    }
}
