package com.bejonb.feature.common

import com.bejonb.OverlayDest
import com.bejonb.feature.plan.PlanViewMode
import com.bejonb.resolveAutoTourSection
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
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

    @Test
    fun `resolveAutoTourSection waits for DataStore load and respects auto toggle demo and modal guards`() {
        assertNull(
            resolveAutoTourSection(
                settingsLoaded = false,
                tourProgressLoaded = true,
                tourAutoEnabled = true,
                isDemoMode = false,
                isBlockedByModal = false,
                overlay = null,
                page = 0,
                showReviewBox = false,
                planViewMode = PlanViewMode.LIST,
                tourProgress = emptyMap(),
            ),
        )
        assertNull(
            resolveAutoTourSection(
                settingsLoaded = true,
                tourProgressLoaded = false,
                tourAutoEnabled = true,
                isDemoMode = false,
                isBlockedByModal = false,
                overlay = null,
                page = 0,
                showReviewBox = false,
                planViewMode = PlanViewMode.LIST,
                tourProgress = emptyMap(),
            ),
        )
        assertNull(
            resolveAutoTourSection(
                settingsLoaded = true,
                tourProgressLoaded = true,
                tourAutoEnabled = false,
                isDemoMode = false,
                isBlockedByModal = false,
                overlay = null,
                page = 0,
                showReviewBox = false,
                planViewMode = PlanViewMode.LIST,
                tourProgress = emptyMap(),
            ),
        )
        assertNull(
            resolveAutoTourSection(
                settingsLoaded = true,
                tourProgressLoaded = true,
                tourAutoEnabled = true,
                isDemoMode = true,
                isBlockedByModal = false,
                overlay = null,
                page = 0,
                showReviewBox = false,
                planViewMode = PlanViewMode.LIST,
                tourProgress = emptyMap(),
            ),
        )
        assertNull(
            resolveAutoTourSection(
                settingsLoaded = true,
                tourProgressLoaded = true,
                tourAutoEnabled = true,
                isDemoMode = false,
                isBlockedByModal = true,
                overlay = null,
                page = 0,
                showReviewBox = false,
                planViewMode = PlanViewMode.LIST,
                tourProgress = emptyMap(),
            ),
        )
    }

    @Test
    fun `resolveAutoTourSection maps tabs overlays and respects completed or skipped status`() {
        assertEquals(
            TourSection.TODAY,
            resolveAutoTourSection(true, true, true, false, false, null, 0, false, PlanViewMode.LIST, emptyMap()),
        )
        assertEquals(
            TourSection.CALENDAR,
            resolveAutoTourSection(true, true, true, false, false, null, 1, false, PlanViewMode.LIST, emptyMap()),
        )
        assertEquals(
            TourSection.PLAN,
            resolveAutoTourSection(true, true, true, false, false, null, 2, false, PlanViewMode.LIST, emptyMap()),
        )
        assertEquals(
            TourSection.REVIEW,
            resolveAutoTourSection(true, true, true, false, false, null, 2, true, PlanViewMode.REVIEW, emptyMap()),
        )
        assertEquals(
            TourSection.ANALYTICS,
            resolveAutoTourSection(true, true, true, false, false, null, 3, false, PlanViewMode.LIST, emptyMap()),
        )
        assertEquals(
            TourSection.SETTINGS,
            resolveAutoTourSection(true, true, true, false, false, OverlayDest.Settings, 0, false, PlanViewMode.LIST, emptyMap()),
        )
        assertEquals(
            TourSection.FOCUS,
            resolveAutoTourSection(true, true, true, false, false, OverlayDest.Timer(1), 0, false, PlanViewMode.LIST, emptyMap()),
        )
        assertNull(
            resolveAutoTourSection(
                true, true, true, false, false, null, 0, false, PlanViewMode.LIST,
                mapOf(TourSection.TODAY.key to (TourStatus.COMPLETED.name to null)),
            ),
        )
        assertNull(
            resolveAutoTourSection(
                true, true, true, false, false, null, 0, false, PlanViewMode.LIST,
                mapOf(TourSection.TODAY.key to (TourStatus.SKIPPED.name to "week")),
            ),
        )
        assertEquals(
            TourSection.TODAY,
            resolveAutoTourSection(
                true, true, true, false, false, null, 0, false, PlanViewMode.LIST,
                mapOf(TourSection.TODAY.key to (TourStatus.IN_PROGRESS.name to "week")),
            ),
        )
    }
}
