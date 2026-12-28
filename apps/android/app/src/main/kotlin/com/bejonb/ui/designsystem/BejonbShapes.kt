package com.bejonb.ui.designsystem

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.unit.dp

/**
 * Single corner-radius scale for Bejonb surfaces so every screen shares one visual language.
 *
 * - [Chip]: pills, tags, small inline badges.
 * - [Control]: inner panels, option tiles, inputs inside cards.
 * - [Card]: standard content cards and list containers (matches segmented outer corners).
 * - [Hero]: top-of-screen hero / summary cards.
 */
object BejonbShapes {
    val Chip = RoundedCornerShape(14.dp)
    val Control = RoundedCornerShape(18.dp)
    val Card = RoundedCornerShape(24.dp)
    val Hero = RoundedCornerShape(28.dp)
}
