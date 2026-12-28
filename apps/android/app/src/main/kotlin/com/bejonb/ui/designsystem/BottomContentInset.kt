package com.bejonb.ui.designsystem

import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Bottom padding that keeps the last list row above the floating dock, paused timer mini bar
 * and transient undo bar. Provided by the app shell and consumed by tab scroll containers.
 */
val LocalBejonbBottomContentInset = compositionLocalOf { 112.dp }

internal const val BASE_DOCK_INSET_DP = 112
internal const val MINI_BAR_WITH_DOCK_INSET_DP = 184
internal const val MESSAGE_WITH_MINI_BAR_INSET_DP = 216

internal fun bejonbBottomContentInsetDp(
    showDock: Boolean,
    showMiniBar: Boolean,
    showMessage: Boolean,
): Int = when {
    showMiniBar && showMessage -> MESSAGE_WITH_MINI_BAR_INSET_DP
    showMiniBar && showDock -> MINI_BAR_WITH_DOCK_INSET_DP
    showMiniBar -> MINI_BAR_WITH_DOCK_INSET_DP
    showDock -> BASE_DOCK_INSET_DP
    showMessage -> BASE_DOCK_INSET_DP
    else -> BASE_DOCK_INSET_DP
}
