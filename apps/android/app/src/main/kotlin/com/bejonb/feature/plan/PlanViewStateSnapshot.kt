package com.bejonb.feature.plan

import com.bejonb.domain.engine.PlanTimeframe
import java.time.LocalDate

/** Serializable snapshot for restoring Planner view state cleanly (A06). */
data class PlanViewStateSnapshot(
    val selectedDateIso: String,
    val timeframeName: String,
    val viewModeName: String,
    val selectedSubjectId: String?,
) {
    fun restore(
        fallbackDate: LocalDate,
        reviewBoxEnabled: Boolean,
    ): RestoredPlanViewState {
        val date = runCatching { LocalDate.parse(selectedDateIso) }.getOrDefault(fallbackDate)
        val tf = PlanTimeframe.entries.firstOrNull { it.name == timeframeName } ?: PlanTimeframe.WEEK
        val rawMode = PlanViewMode.entries.firstOrNull { it.name == viewModeName } ?: PlanViewMode.LIST
        val safeMode = if (rawMode == PlanViewMode.REVIEW && !reviewBoxEnabled) PlanViewMode.LIST else rawMode
        return RestoredPlanViewState(
            selectedDate = date,
            timeframe = tf,
            viewMode = safeMode,
            selectedSubjectId = selectedSubjectId,
        )
    }
}

data class RestoredPlanViewState(
    val selectedDate: LocalDate,
    val timeframe: PlanTimeframe,
    val viewMode: PlanViewMode,
    val selectedSubjectId: String?,
)
