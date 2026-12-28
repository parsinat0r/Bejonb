package com.bejonb.feature.plan

import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import com.bejonb.data.sync.BatchMoveRequest
import com.bejonb.domain.engine.RecurrenceEditScope
import com.bejonb.domain.engine.ResolvedStudyOccurrence
import com.bejonb.domain.engine.TriageCandidate
import com.bejonb.domain.engine.TriageReason
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.TaskPriority
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.time.LocalDate

@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w390dp-h844dp-xhdpi")
class PlanTriageSheetTest {
    @get:Rule
    val composeRule = createComposeRule()

    @Test
    fun `opens opt-in with zero checked, disabled apply, and shows no-fit copy`() {
        var applied: List<BatchMoveRequest>? = null
        val movable = TriageCandidate(
            occurrence = ResolvedStudyOccurrence(
                item = StudyItem(id = "m1", title = "ریاضی", estimatedMinutes = 40, priority = TaskPriority.P1, scheduledDate = "2026-12-25"),
                subject = null,
                occurrenceDate = "2026-12-25",
                occurrenceKey = "ONCE",
                done = false,
                actualMinutes = 0,
            ),
            reason = TriageReason.OVERDUE,
            suggestedDate = LocalDate.of(2026, 12, 28),
        )
        val unmovable = TriageCandidate(
            occurrence = ResolvedStudyOccurrence(
                item = StudyItem(id = "u1", title = "پروژه سنگین", estimatedMinutes = 480, priority = TaskPriority.P3, scheduledDate = "2026-12-27"),
                subject = null,
                occurrenceDate = "2026-12-27",
                occurrenceKey = "ONCE",
                done = false,
                actualMinutes = 0,
            ),
            reason = TriageReason.CAPACITY,
            suggestedDate = null,
        )

        composeRule.setContent {
            MaterialTheme {
                PlanOverdueTriageSheet(
                    candidates = listOf(movable, unmovable),
                    onApply = { applied = it },
                    onDismiss = {},
                )
            }
        }

        composeRule.onNodeWithText("پیشنهادها برای همهٔ گروه‌هاست.").assertExists()
        composeRule.onNodeWithText("تا هفت روز آینده جا پیدا نشد.").assertExists()
        composeRule.onNodeWithText("انتقال ۰ وظیفه").assertIsNotEnabled()

        composeRule.onNodeWithText("ریاضی · عقب‌افتاده").performClick()
        composeRule.onNodeWithText("انتقال ۱ وظیفه").assertIsEnabled().performClick()

        assertEquals(
            listOf(BatchMoveRequest("m1", "2026-12-25", "2026-12-28", RecurrenceEditScope.ALL)),
            applied,
        )
    }
}
