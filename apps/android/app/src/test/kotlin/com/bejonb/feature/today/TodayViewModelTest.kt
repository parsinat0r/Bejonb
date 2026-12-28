package com.bejonb.feature.today

import android.content.Context
import androidx.room.Room
import app.cash.turbine.test
import com.bejonb.core.edition.CloudSyncProvider
import com.bejonb.core.edition.ExternalScoreSummary
import com.bejonb.core.edition.ExternalScoreTracker
import com.bejonb.core.edition.PlanSeeder
import com.bejonb.data.database.BejonbDatabaseHolder
import com.bejonb.data.database.UniversalDao
import com.bejonb.data.preferences.BejonbPreferences
import com.bejonb.data.sync.BejonbRepository
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain
import kotlinx.coroutines.withTimeout
import org.junit.After
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment

@RunWith(RobolectricTestRunner::class)
class TodayViewModelTest {
    private val dispatcher = UnconfinedTestDispatcher()
    private lateinit var holder: BejonbDatabaseHolder
    private lateinit var vm: TodayViewModel

    @Before
    fun setup() {
        Dispatchers.setMain(dispatcher)
        val context: Context = RuntimeEnvironment.getApplication()
        val prefs = BejonbPreferences(context)
        holder = BejonbDatabaseHolder(context, prefs)
        val repo = BejonbRepository(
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
        vm = TodayViewModel(context, repo)
    }

    @After
    fun teardown() {
        holder.realDb.close()
        holder.demoDb.close()
        Dispatchers.resetMain()
    }

    @Test
    fun `toggleFloorShield updates state flag`() = runBlocking {
        vm.onIntent(TodayIntent.ToggleFloorShield)
        val updated = withTimeout(5_000) {
            vm.state.first { it.floorShieldOnly }
        }
        assertTrue(updated.floorShieldOnly)
    }

    @Test
    fun `stays loading until edition seeding completes`() = runBlocking {
        val context: Context = RuntimeEnvironment.getApplication()
        val prefs = BejonbPreferences(context)
        val localHolder = BejonbDatabaseHolder(context, prefs)
        val gate = CompletableDeferred<Unit>()
        val repo = BejonbRepository(
            context = context,
            dbHolder = localHolder,
            prefs = prefs,
            planSeeder = object : PlanSeeder {
                override suspend fun ensureSeededIfNeeded(dao: UniversalDao) {
                    gate.await()
                }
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
        val localVm = TodayViewModel(context, repo)
        localVm.state.test {
            val first = awaitItem()
            assertTrue(first.isLoading)
            gate.complete(Unit)
            var item = awaitItem()
            while (item.isLoading) item = awaitItem()
            assertTrue(!item.isLoading)
            cancelAndIgnoreRemainingEvents()
        }
        localHolder.realDb.close()
        localHolder.demoDb.close()
    }
}
