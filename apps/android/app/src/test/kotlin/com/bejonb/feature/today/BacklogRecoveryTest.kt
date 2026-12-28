package com.bejonb.feature.today

import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.semantics.SemanticsProperties
import com.bejonb.domain.engine.ResolvedStudyOccurrence
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.TaskPriority
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.time.LocalDate

@RunWith(RobolectricTestRunner::class)
class BacklogRecoveryTest {
    @get:Rule
    val composeRule = createComposeRule()

    private val today = LocalDate.of(2026, 12, 27)
    private val occurrence = ResolvedStudyOccurrence(
        item = StudyItem(
            id = "math-1",
            title = "مرور ریاضی",
            estimatedMinutes = 45,
            priority = TaskPriority.P1,
            scheduledDate = "2026-12-25",
        ),
        subject = null,
        occurrenceDate = "2026-12-25",
        occurrenceKey = "2026-12-25",
        done = false,
        actualMinutes = 0,
    )

    @Test
    fun `opens neutral with apply disabled and no reschedule preselected`() {
        composeRule.setContent {
            MaterialTheme {
                BacklogRecoverySheet(
                    overdueOccurrences = listOf(occurrence),
                    today = today,
                    onDismiss = {},
                    onApply = {},
                )
            }
        }
        composeRule.onNodeWithText("اعمال تغییرات").assertIsNotEnabled()
        composeRule.onNodeWithText("انتقال به...").assert(SemanticsMatcher.expectValue(SemanticsProperties.Selected, false))
    }

    @Test
    fun `explicit choice enables apply and produce one decision`() {
        var applied: List<UniversalBacklogDecision>? = null
        composeRule.setContent {
            MaterialTheme {
                BacklogRecoverySheet(
                    overdueOccurrences = listOf(occurrence),
                    today = today,
                    onDismiss = {},
                    onApply = { applied = it },
                )
            }
        }
        composeRule.onNodeWithText("انجام شد").performClick()
        composeRule.onNodeWithText("اعمال (۱)").assertIsEnabled().performClick()
        assertEquals(1, applied?.size)
        assertTrue(applied!!.single() is UniversalBacklogDecision.MarkDone)
    }
}
