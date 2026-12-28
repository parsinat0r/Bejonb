package com.bejonb.feature.plan

import com.bejonb.domain.engine.PlanSection
import com.bejonb.domain.engine.PlanTimeframe
import java.time.LocalDate

/** Serializable snapshot for restoring Planner view state cleanly (A06 / C09). */
data class PlanViewStateSnapshot(
    val selectedDateIso: String,
    val timeframeName: String,
    val viewModeName: String,
    val selectedSubjectId: String?,
    val sectionName: String = PlanSection.DAY.name,
    val upcomingStartIso: String? = null,
    val logbookEndIso: String? = null,
) {
    fun restore(
        fallbackDate: LocalDate,
        reviewBoxEnabled: Boolean,
    ): RestoredPlanViewState {
        val date = runCatching { LocalDate.parse(selectedDateIso) }.getOrDefault(fallbackDate)
        val tf = PlanTimeframe.entries.firstOrNull { it.name == timeframeName } ?: PlanTimeframe.WEEK
        val rawMode = PlanViewMode.entries.firstOrNull { it.name == viewModeName } ?: PlanViewMode.LIST
        val safeMode = if (rawMode == PlanViewMode.REVIEW && !reviewBoxEnabled) PlanViewMode.LIST else rawMode
        val section = PlanSection.entries.firstOrNull { it.name == sectionName } ?: PlanSection.DAY
        val minUpcoming = fallbackDate.plusDays(1)
        val upcomingStart = upcomingStartIso
            ?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
            ?.let { if (it.isBefore(minUpcoming)) minUpcoming else it }
            ?: minUpcoming
        val logbookEnd = logbookEndIso
            ?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
            ?.let { if (it.isAfter(fallbackDate)) fallbackDate else it }
            ?: fallbackDate
        return RestoredPlanViewState(
            selectedDate = date,
            timeframe = tf,
            viewMode = safeMode,
            selectedSubjectId = selectedSubjectId,
            section = section,
            upcomingStart = upcomingStart,
            logbookEnd = logbookEnd,
        )
    }
}

data class RestoredPlanViewState(
    val selectedDate: LocalDate,
    val timeframe: PlanTimeframe,
    val viewMode: PlanViewMode,
    val selectedSubjectId: String?,
    val section: PlanSection = PlanSection.DAY,
    val upcomingStart: LocalDate = LocalDate.now().plusDays(1),
    val logbookEnd: LocalDate = LocalDate.now(),
)
