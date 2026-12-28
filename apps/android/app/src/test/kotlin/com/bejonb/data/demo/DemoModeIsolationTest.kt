package com.bejonb.data.demo

import android.content.Context
import com.bejonb.core.edition.CloudSyncProvider
import com.bejonb.core.edition.ExternalScoreSummary
import com.bejonb.core.edition.ExternalScoreTracker
import com.bejonb.core.edition.PlanSeeder
import com.bejonb.data.database.BejonbDatabaseHolder
import com.bejonb.data.database.UniversalDao
import com.bejonb.data.preferences.BejonbPreferences
import com.bejonb.data.sync.BejonbRepository
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.Subject
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment

@RunWith(RobolectricTestRunner::class)
class DemoModeIsolationTest {
    private lateinit var holder: BejonbDatabaseHolder
    private lateinit var repo: BejonbRepository

    @Before
    fun setup() {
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
    }

    @After
    fun teardown() {
        holder.realDb.close()
        holder.demoDb.close()
    }

    @Test
    fun `activating and editing in demo mode does not touch real database`() = runBlocking {
        repo.upsertSubject(Subject(id = "real-sub", name = "درس واقعی", updatedAt = 1000L))
        repo.upsertStudyItem(
            StudyItem(
                id = "real-item",
                subjectId = "real-sub",
                title = "تسک واقعی",
                scheduledDate = "2026-12-15",
                updatedAt = 1000L,
            ),
        )
        assertEquals(1, repo.studyItems.first().size)

        repo.setDemoMode(true)
        val demoItems = repo.studyItems.first()
        assertTrue(demoItems.size > 1)
        assertTrue(demoItems.none { it.id == "real-item" })

        // Add an item inside Demo Mode
        repo.upsertStudyItem(
            StudyItem(
                id = "demo-extra",
                subjectId = demoItems.first().subjectId,
                title = "تسک آزمایشی دمو",
                scheduledDate = "2026-12-15",
                updatedAt = 2000L,
            ),
        )

        // Exit Demo Mode -> real data intact and demo-extra is gone
        repo.setDemoMode(false)
        val backToReal = repo.studyItems.first()
        assertEquals(1, backToReal.size)
        assertEquals("real-item", backToReal.first().id)
    }
}
