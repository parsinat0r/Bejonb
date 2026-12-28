package com.bejonb.feature.plan

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.bejonb.domain.date.JalaliCalendar
import com.bejonb.domain.engine.BurnupPoint
import com.bejonb.domain.text.toPersianDigits
import com.bejonb.domain.text.toPersianDuration
import com.bejonb.ui.designsystem.BejonbShapes
import com.bejonb.ui.designsystem.tabular
import java.time.LocalDate
import kotlin.math.roundToInt

@Composable
fun BurnupChart(
    points: List<BurnupPoint>,
    modifier: Modifier = Modifier,
) {
    var selectedIdx by remember(points) { mutableStateOf<Int?>(null) }
    val cs = MaterialTheme.colorScheme
    val plannedColor = cs.outlineVariant
    val doneColor = cs.primary
    val fillTop = cs.primary.copy(alpha = 0.25f)
    val totalPlanned = points.lastOrNull()?.plannedCumulativeMinutes ?: 0
    val totalDone = points.lastOrNull()?.completedCumulativeMinutes ?: 0

    Card(
        modifier = modifier.fillMaxWidth(),
        shape = BejonbShapes.Hero,
        colors = CardDefaults.cardColors(containerColor = cs.surfaceContainerLow),
    ) {
        Column(
            modifier = Modifier.padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Text(
                text = "پیشرفت تجمعی",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
            )
            if (totalPlanned <= 0 || points.isEmpty()) {
                Text(
                    text = "هنوز داده‌ای برای نمودار نیست",
                    style = MaterialTheme.typography.bodyMedium,
                    color = cs.onSurfaceVariant,
                )
            } else {
                Text(
                    text = "انجام‌شده: ${totalDone.toPersianDigits()} از ${totalPlanned.toPersianDigits()} دقیقه",
                    style = MaterialTheme.typography.bodyMedium.tabular,
                    color = cs.onSurfaceVariant,
                )
                val focusPoint = selectedIdx?.let { points.getOrNull(it) } ?: points.lastOrNull()
                if (focusPoint != null) {
                    val dateFa = runCatching {
                        JalaliCalendar.formatShort(LocalDate.parse(focusPoint.localDate))
                    }.getOrDefault(focusPoint.localDate)
                    Text(
                        text = "روز ${focusPoint.dayNumber.toPersianDigits()} ($dateFa) · انجام‌شده ${focusPoint.completedCumulativeMinutes.toPersianDuration()} از ${focusPoint.plannedCumulativeMinutes.toPersianDuration()}",
                        style = MaterialTheme.typography.bodySmall.tabular,
                        color = cs.primary,
                    )
                }
                if (points.size > 1) {
                    val maxY = (points.maxOfOrNull { maxOf(it.plannedCumulativeMinutes, it.completedCumulativeMinutes) } ?: 1)
                        .coerceAtLeast(1)
                    Spacer(Modifier.height(4.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        val firstFa = runCatching { JalaliCalendar.formatShort(LocalDate.parse(points.first().localDate)) }.getOrDefault("")
                        val lastFa = runCatching { JalaliCalendar.formatShort(LocalDate.parse(points.last().localDate)) }.getOrDefault("")
                        Text(firstFa, style = MaterialTheme.typography.labelSmall.tabular, color = cs.onSurfaceVariant)
                        Text("سقف: ${maxY.toPersianDigits()} دقیقه", style = MaterialTheme.typography.labelSmall.tabular, color = cs.onSurfaceVariant)
                        Text(lastFa, style = MaterialTheme.typography.labelSmall.tabular, color = cs.onSurfaceVariant)
                    }
                    Canvas(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(150.dp)
                            .pointerInput(points.size) {
                                detectTapGestures { offset ->
                                    val idx = ((offset.x / size.width) * (points.size - 1))
                                        .roundToInt()
                                        .coerceIn(0, points.lastIndex)
                                    selectedIdx = idx
                                }
                            },
                    ) {
                        val maxF = maxY.toFloat()
                        val stepX = size.width / (points.size - 1)
                        val plannedPath = Path()
                        val donePath = Path()
                        val fillPath = Path()
                        points.forEachIndexed { idx, p ->
                            val x = idx * stepX
                            val yPlan = size.height - (p.plannedCumulativeMinutes / maxF) * size.height
                            val yDone = size.height - (p.completedCumulativeMinutes / maxF) * size.height
                            if (idx == 0) {
                                plannedPath.moveTo(x, yPlan)
                                donePath.moveTo(x, yDone)
                                fillPath.moveTo(x, size.height)
                                fillPath.lineTo(x, yDone)
                            } else {
                                plannedPath.lineTo(x, yPlan)
                                donePath.lineTo(x, yDone)
                                fillPath.lineTo(x, yDone)
                            }
                        }
                        fillPath.lineTo((points.size - 1) * stepX, size.height)
                        fillPath.close()

                        drawPath(
                            path = fillPath,
                            brush = Brush.verticalGradient(listOf(fillTop, fillTop.copy(alpha = 0f))),
                        )
                        drawPath(plannedPath, color = plannedColor, style = Stroke(width = 4f, cap = StrokeCap.Round))
                        drawPath(donePath, color = doneColor, style = Stroke(width = 6f, cap = StrokeCap.Round))

                        selectedIdx?.let { idx ->
                            val p = points[idx]
                            val x = idx * stepX
                            val yDone = size.height - (p.completedCumulativeMinutes / maxF) * size.height
                            drawLine(
                                color = doneColor.copy(alpha = 0.35f),
                                start = Offset(x, 0f),
                                end = Offset(x, size.height),
                                strokeWidth = 2f,
                            )
                            drawCircle(color = doneColor, radius = 10f, center = Offset(x, yDone))
                        }
                    }
                }
            }
        }
    }
}
