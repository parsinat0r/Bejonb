package com.bejonb.feature.common

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class SectionTourTest {

    @Test
    fun `all ten sections are present in authored order with unique step IDs`() {
        assertEquals(10, SectionTourSteps.allSections.size)
        SectionTourSteps.allSections.forEach { section ->
            val steps = SectionTourSteps.stepsFor(section)
            assertTrue("Section $section should have steps", steps.isNotEmpty())
            assertEquals(
                "Step IDs must be unique in $section",
                steps.size,
                steps.map { it.id }.toSet().size,
            )
            steps.forEach { step ->
                assertTrue(step.titleFa.isNotBlank())
                assertTrue(step.bodyFa.isNotBlank())
            }
        }
    }

    @Test
    fun `today empty state replaces summary with empty alternative`() {
        val populated = SectionTourSteps.stepsFor(TourSection.TODAY, isEmptyState = false)
        val empty = SectionTourSteps.stepsFor(TourSection.TODAY, isEmptyState = true)
        assertTrue(populated.any { it.id == "summary" })
        assertTrue(populated.none { it.id == "empty" })
        assertTrue(empty.any { it.id == "empty" && it.isEmptyAlternative })
        assertTrue(empty.none { it.id == "summary" })
    }

    @Test
    fun `absent optional targets are omitted before numbering`() {
        val filtered = SectionTourSteps.stepsFor(
            section = TourSection.TODAY,
            isEmptyState = false,
            availableTargets = setOf("add", "week", "summary", "today-ai", "gear"),
        )
        assertEquals(5, filtered.size)
        assertTrue(filtered.none { it.id == "task" || it.id == "play" })
    }

    @Test
    fun `resumeIndexFor restores valid step ID and falls back to 0 on unknown ID`() {
        val steps = SectionTourSteps.stepsFor(TourSection.SETTINGS)
        assertEquals(3, SectionTourSteps.resumeIndexFor(steps, "set-calendar"))
        assertEquals(0, SectionTourSteps.resumeIndexFor(steps, "unknown-step"))
        assertEquals(0, SectionTourSteps.resumeIndexFor(steps, null))
    }

    @Test
    fun `analytics empty state uses first-session copy`() {
        val steps = SectionTourSteps.stepsFor(TourSection.ANALYTICS, isEmptyState = true)
        assertEquals(
            "برای دیدن آمار، اولین تمرکزت رو از صفحهٔ امروز شروع کن.",
            steps.first().bodyFa,
        )
    }
}
