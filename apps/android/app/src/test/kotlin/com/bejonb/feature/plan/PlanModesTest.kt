package com.bejonb.feature.plan

import android.content.Context
import androidx.room.Room
import com.bejonb.core.edition.CloudSyncProvider
import com.bejonb.core.edition.ExternalScoreSummary
import com.bejonb.core.edition.ExternalScoreTracker
import com.bejonb.core.edition.PlanSeeder
import com.bejonb.data.database.BejonbDatabaseHolder
import com.bejonb.data.database.UniversalDao
import com.bejonb.data.preferences.BejonbPreferences
import com.bejonb.data.sync.BejonbRepository
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.TaskPriority
import com.bejonb.feature.today.UniversalBacklogDecision
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain
import kotlinx.coroutines.withTimeout
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import java.time.LocalDate

@RunWith(RobolectricTestRunner::class)
class PlanModesTest {
    private val dispatcher = UnconfinedTestDispatcher()
    private lateinit var holder: BejonbDatabaseHolder
    private lateinit var repo: BejonbRepository
    private lateinit var vm: PlanViewModel

    @Before
    fun setup() {
        Dispatchers.setMain(dispatcher)
        val context: Context = RuntimeEnvironment.getApplication()
        val prefs = BejonbPreferences(context)
        holder = BejonbDatabaseHolder(context, prefs)
        repo = BejonbRepository(
            context = context,
            dbHolder = holder,
            prefs = prefs,
            planSeeder = object : PlanSeeder {
                override suspend fun ensureSeededIfNeeded(dao: UniversalDao) = Unit
            },
            cloudSync = object : CloudSyncProvider {
                override val isSupported = false
                override suspend fun syncNow() = Result.success(Unit)
                override suspend fun login(baseUrl: String, password: String) = Result.success(Unit)
            },
            externalScoreTracker = object : ExternalScoreTracker {
                override val isEnabled = false
                override suspend fun fetchLatestSummary() = Result.success<ExternalScoreSummary?>(null)
            },
        )
        vm = PlanViewModel(repo)
    }

    @After
    fun teardown() {
        holder.realDb.close()
        holder.demoDb.close()
        Dispatchers.resetMain()
    }

    @Test
    fun `overdue occurrence appears once and uses canonical occurrence key`() = runBlocking {
        val today = LocalDate.now()
        val yesterday = today.minusDays(1).toString()
        repo.upsertStudyItem(
            StudyItem(
                id = "math-overdue",
                title = "ریاضی",
                estimatedMinutes = 45,
                priority = TaskPriority.P1,
                scheduledDate = yesterday,
            ),
        )
        val state = withTimeout(5_000) {
            vm.state.first { it.overdueItems.isNotEmpty() }
        }
        assertEquals(1, state.overdueItems.size)
        assertEquals(ItemCompletion.ONCE, state.overdueItems.single().occurrenceKey)
        assertFalse(state.timeframeItems.any { it.item.id == "math-overdue" })
        assertTrue(state.overdueItems.none { it.item.id in state.timeframeItems.map { f -> f.item.id } })

        // Applying explicit move should relocate the occurrence without duplication.
        val occ = state.overdueItems.single()
        vm.onIntent(
            PlanIntent.ApplyBacklogDecisions(
                listOf(UniversalBacklogDecision.Move(occ, today.toString())),
            ),
        )
        val afterMove = withTimeout(5_000) {
            vm.state.first { it.overdueItems.isEmpty() && it.timeframeItems.any { f -> f.item.id == "math-overdue" } }
        }
        assertEquals(1, afterMove.timeframeItems.count { it.item.id == "math-overdue" })

        // Undo restores the original date and removes duplicate again.
        vm.onIntent(PlanIntent.UndoBacklogDecisions(listOf("math-overdue" to yesterday), emptyList()))
        val afterUndo = withTimeout(5_000) {
            vm.state.first { it.overdueItems.any { f -> f.item.id == "math-overdue" } }
        }
        assertFalse(afterUndo.timeframeItems.any { f -> f.item.id == "math-overdue" })
    }
}
