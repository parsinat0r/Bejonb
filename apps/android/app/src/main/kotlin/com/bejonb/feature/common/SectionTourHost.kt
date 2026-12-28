package com.bejonb.feature.common

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.bejonb.domain.text.toPersianDigits
import com.bejonb.ui.designsystem.BejonbShapes
import com.bejonb.ui.designsystem.segmentedItemShape

/**
 * In-window Compose sheet for replaying any of the ten Bejonb section tours (A10 / B22 / C18–C20).
 * Never triggers writes, timers, permissions, or network requests.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TourPickerSheet(
    reviewBoxEnabled: Boolean,
    progressByKey: Map<String, Pair<String, String?>> = emptyMap(),
    onSelectSection: (TourSection) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surfaceContainerLow,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(2.dp),
        ) {
            Text(
                text = "راهنمای بخش‌ها",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                modifier = Modifier
                    .padding(bottom = 4.dp)
                    .semantics { heading() },
            )
            Text(
                text = "یک بخش رو انتخاب کن تا با هم مرورش کنیم.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(bottom = 12.dp),
            )
            val sections = SectionTourSteps.allSections
            sections.forEachIndexed { idx, section ->
                val disabledReview = section == TourSection.REVIEW && !reviewBoxEnabled
                Surface(
                    onClick = { if (!disabledReview) onSelectSection(section) },
                    enabled = !disabledReview,
                    shape = segmentedItemShape(idx, sections.size, outer = 20.dp, inner = 6.dp),
                    color = MaterialTheme.colorScheme.surfaceContainerHigh,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = section.labelFa,
                                style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                                color = if (disabledReview) {
                                    MaterialTheme.colorScheme.onSurfaceVariant
                                } else {
                                    MaterialTheme.colorScheme.onSurface
                                },
                            )
                            if (disabledReview) {
                                Text(
                                    text = "برای دیدن این راهنما، جعبهٔ مرور رو از بخش امروز و برنامه‌ریزی روشن کن.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                        if (!disabledReview) {
                            val inProgress = progressByKey[section.key]?.first == TourStatus.IN_PROGRESS.name
                            Text(
                                text = if (inProgress) "ادامهٔ راهنما" else "دیدن راهنما",
                                style = MaterialTheme.typography.labelLarge,
                                color = MaterialTheme.colorScheme.primary,
                            )
                        }
                    }
                }
            }
            Spacer(Modifier.height(16.dp))
        }
    }
}

/**
 * Interactive walkthrough sheet presenting the exact authored Persian steps for [section].
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SectionTourSheet(
    section: TourSection,
    isEmptyState: Boolean = false,
    initialStepId: String? = null,
    onStepShown: (TourSection, stepId: String) -> Unit = { _, _ -> },
    onDisableAutoTours: () -> Unit,
    onComplete: (TourSection) -> Unit,
    onSkip: (TourSection, lastStepId: String?) -> Unit,
) {
    val steps = remember(section, isEmptyState) {
        SectionTourSteps.stepsFor(section, isEmptyState = isEmptyState)
    }
    if (steps.isEmpty()) return

    var index by remember(section, initialStepId) {
        mutableIntStateOf(SectionTourSteps.resumeIndexFor(steps, initialStepId))
    }
    val current = steps[index.coerceIn(0, steps.lastIndex)]
    androidx.compose.runtime.LaunchedEffect(section, current.id) {
        onStepShown(section, current.id)
    }
    val isFirst = index == 0
    val isLast = index >= steps.lastIndex
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)

    BackHandler {
        onSkip(section, current.id)
    }

    ModalBottomSheet(
        onDismissRequest = { onSkip(section, current.id) },
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surfaceContainerLow,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Surface(
                    shape = BejonbShapes.Chip,
                    color = MaterialTheme.colorScheme.primaryContainer,
                ) {
                    Text(
                        text = "${section.labelFa} · مرحلهٔ ${(index + 1).toPersianDigits()} از ${steps.size.toPersianDigits()}",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onPrimaryContainer,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                    )
                }
                TextButton(onClick = { onSkip(section, current.id) }) {
                    Text("رد کردن")
                }
            }

            Text(
                text = current.titleFa,
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.semantics { heading() },
            )
            Text(
                text = current.bodyFa,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                if (!isFirst) {
                    OutlinedButton(
                        onClick = { index = (index - 1).coerceAtLeast(0) },
                        shape = CircleShape,
                        modifier = Modifier.height(48.dp),
                    ) {
                        Text("قبلی")
                    }
                }
                Button(
                    onClick = {
                        if (isLast) {
                            onComplete(section)
                        } else {
                            index = (index + 1).coerceAtMost(steps.lastIndex)
                        }
                    },
                    shape = CircleShape,
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp),
                ) {
                    Text(if (isLast) "فهمیدم" else "بعدی")
                }
            }

            TextButton(
                onClick = {
                    onDisableAutoTours()
                    onSkip(section, current.id)
                },
                modifier = Modifier.align(Alignment.CenterHorizontally),
            ) {
                Text(
                    text = "دیگه راهنماها رو نشون نده",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Spacer(Modifier.height(6.dp))
        }
    }
}
