package com.bejonb.feature.today

import com.bejonb.domain.engine.UniversalPlanEngine
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.Subject
import org.junit.Assert.assertEquals
import org.junit.Test

class AnalyticsSummaryTest {
    @Test
    fun `subject totals include unassigned and archived group items under عمومی`() {
        val active = Subject(id = "math", name = "ریاضی", sortOrder = 0)
        val archived = Subject(id = "old", name = "قدیمی", sortOrder = 1, isArchived = true)
        val items = listOf(
            StudyItem(id = "a", title = "a", subjectId = "math", estimatedMinutes = 30),
            StudyItem(id = "b", title = "b", subjectId = null, estimatedMinutes = 20),
            StudyItem(id = "c", title = "c", subjectId = "old", estimatedMinutes = 10),
        )
        val completions = mapOf(
            ("a" to ItemCompletion.ONCE) to ItemCompletion("a", ItemCompletion.ONCE, done = true),
            ("c" to ItemCompletion.ONCE) to ItemCompletion("c", ItemCompletion.ONCE, done = true),
        )
        val stats = UniversalPlanEngine.computeSubjectStats(
            items = items,
            completions = completions,
            sessions = emptyList(),
            subjects = listOf(active, archived),
        )
        assertEquals(2, stats.size)
        assertEquals("ریاضی", stats[0].subject.name)
        assertEquals(1, stats[0].completedTasks)
        assertEquals(1, stats[0].totalTasks)
        assertEquals("عمومی", stats[1].subject.name)
        assertEquals(1, stats[1].completedTasks)
        assertEquals(2, stats[1].totalTasks)
        assertEquals(40, stats.sumOf { it.completedMinutes })
        assertEquals(60, stats.sumOf { it.totalMinutes })
    }
}
