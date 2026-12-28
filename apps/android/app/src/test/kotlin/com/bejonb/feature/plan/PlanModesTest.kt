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

    @Test
    fun `inbox completion uses canonical ONCE key and moves task to logbook`() = runBlocking {
        repo.upsertStudyItem(
            StudyItem(
                id = "inbox-1",
                title = "خرید دفترچه",
                estimatedMinutes = 15,
                scheduledDate = null,
            ),
        )
        val initial = withTimeout(5_000) {
            vm.state.first { it.inboxItems.any { r -> r.item.id == "inbox-1" } }
        }
        assertEquals(ItemCompletion.ONCE, initial.inboxItems.single { it.item.id == "inbox-1" }.occurrenceKey)

        vm.onIntent(PlanIntent.ToggleItem("inbox-1", ItemCompletion.ONCE, true))
        val afterDone = withTimeout(5_000) {
            vm.state.first { it.inboxItems.none { r -> r.item.id == "inbox-1" } }
        }
        assertTrue(afterDone.inboxItems.none { it.item.id == "inbox-1" })

        vm.onIntent(PlanIntent.SetSection(com.bejonb.domain.engine.PlanSection.LOGBOOK))
        val logbook = withTimeout(5_000) {
            vm.state.first { it.logbookGroups.any { g -> g.date == null && g.rows.any { r -> r.item.id == "inbox-1" } } }
        }
        assertEquals(1, logbook.logbookGroups.single { it.date == null }.rows.size)
    }

    @Test
    fun `atomic batch move splits recurring THIS_ONLY, migrates completion, and undo reverses cleanly`() = runBlocking {
        val today = LocalDate.now()
        val tomorrow = today.plusDays(1)
        repo.upsertStudyItem(
            StudyItem(
                id = "daily-1",
                title = "مطالعه روزانه",
                estimatedMinutes = 25,
                scheduledDate = today.toString(),
                recurrence = com.bejonb.domain.model.RecurrenceRule(type = com.bejonb.domain.model.RecurrenceType.DAILY),
            ),
        )
        repo.toggleItemCompletion("daily-1", today.toString(), completed = true, addedMinutes = 20)

        val undo = repo.applyBatchMove(
            requests = listOf(
                com.bejonb.data.sync.BatchMoveRequest(
                    itemId = "daily-1",
                    fromDate = today.toString(),
                    toDate = tomorrow.toString(),
                    scope = com.bejonb.domain.engine.RecurrenceEditScope.THIS_ONLY,
                ),
            ),
            idGenerator = { "daily-1-split" },
        ).getOrThrow()

        val itemsAfter = repo.studyItems.first().associateBy { it.id }
        assertTrue(today.toString() in itemsAfter["daily-1"]!!.recurrence!!.skippedDates)
        assertEquals(tomorrow.toString(), itemsAfter["daily-1-split"]!!.scheduledDate)
        val compsAfter = repo.completionsMap.first()
        assertTrue(compsAfter["daily-1-split" to ItemCompletion.ONCE]?.done == true)
        assertEquals(20, compsAfter["daily-1-split" to ItemCompletion.ONCE]?.actualMinutes)

        repo.restoreBatchMove(undo)
        val itemsRestored = repo.studyItems.first().associateBy { it.id }
        assertFalse(today.toString() in itemsRestored["daily-1"]!!.recurrence!!.skippedDates)
        assertTrue(itemsRestored["daily-1-split"] == null || itemsRestored["daily-1-split"]!!.deletedAt != null)
        val compsRestored = repo.completionsMap.first()
        assertTrue(compsRestored["daily-1" to today.toString()]?.done == true)
        assertEquals(20, compsRestored["daily-1" to today.toString()]?.actualMinutes)
    }

    @Test
    fun `nullable day cap resets day override back to default 240`() = runBlocking {
        val todayStr = LocalDate.now().toString()
        vm.onIntent(PlanIntent.UpdateDayCap(todayStr, 0))
        val zeroCap = withTimeout(5_000) {
            vm.state.first { it.dayGroups.firstOrNull()?.capMinutes == 0 }
        }
        assertTrue(zeroCap.dayGroups.first().isClosed)

        vm.onIntent(PlanIntent.UpdateDayCap(todayStr, null))
        val resetCap = withTimeout(5_000) {
            vm.state.first { it.dayGroups.firstOrNull()?.capMinutes == 240 }
        }
        assertFalse(resetCap.dayGroups.first().isClosed)
    }
}
