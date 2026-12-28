package com.bejonb.data.sync

import android.content.Context
import androidx.room.withTransaction
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.bejonb.core.edition.CloudSyncProvider
import com.bejonb.core.edition.ExternalScoreSummary
import com.bejonb.core.edition.ExternalScoreTracker
import com.bejonb.core.edition.PlanSeeder
import com.bejonb.data.database.BejonbDatabaseHolder
import com.bejonb.data.database.SyncOutboxEntity
import com.bejonb.data.database.replacePlanManifestAtomically
import com.bejonb.data.database.toDomain
import com.bejonb.data.database.toEntity
import com.bejonb.data.preferences.BejonbPreferences
import com.bejonb.domain.engine.PlanSections
import com.bejonb.domain.engine.RecurrenceEditScope
import com.bejonb.domain.engine.RecurrenceEngine
import com.bejonb.domain.engine.Sm2Scheduler
import com.bejonb.domain.model.DayOverride
import com.bejonb.domain.model.ErrorCard
import com.bejonb.domain.model.GoalEvent
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.MockResult
import com.bejonb.domain.model.PlanManifest
import com.bejonb.domain.model.ReviewRating
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.StudyItemStatus
import com.bejonb.domain.model.StudyPlan
import com.bejonb.domain.model.StudySession
import com.bejonb.domain.model.Subject
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.map
import kotlinx.serialization.json.Json
import java.time.LocalDate
import java.util.UUID
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

data class BatchMoveRequest(
    val itemId: String,
    val fromDate: String?,
    val toDate: String,
    val scope: RecurrenceEditScope = RecurrenceEditScope.ALL,
)

data class BatchMoveUndoState(
    val previousItems: List<StudyItem>,
    val createdItemIds: List<String>,
    val previousCompletions: List<ItemCompletion>,
    val createdCompletionKeys: List<Pair<String, String>>,
)

data class ToggleUndoState(
    val itemId: String,
    val occurrenceKey: String,
    val previousCompletion: ItemCompletion?,
    val previousStatus: StudyItemStatus?,
)

class BejonbRepository(
    private val context: Context,
    private val dbHolder: BejonbDatabaseHolder,
    private val prefs: BejonbPreferences,
    private val planSeeder: PlanSeeder,
    private val cloudSync: CloudSyncProvider,
    private val externalScoreTracker: ExternalScoreTracker,
    private val onWidgetRefresh: suspend (Context) -> Unit = {},
) {
    private val json = Json { ignoreUnknownKeys = true }

    val isSwitchingDatabase: StateFlow<Boolean> = dbHolder.isSwitching

    val subjects: Flow<List<Subject>> = dbHolder.activeDbFlow.flatMapLatest { db ->
        db.universalDao().observeSubjects().map { list -> list.map { it.toDomain() } }
    }

    val studyItems: Flow<List<StudyItem>> = dbHolder.activeDbFlow.flatMapLatest { db ->
        db.universalDao().observeStudyItems().map { list -> list.map { it.toDomain() } }
    }

    val completionsMap: Flow<Map<Pair<String, String>, ItemCompletion>> = dbHolder.activeDbFlow.flatMapLatest { db ->
        db.universalDao().observeCompletions().map { list ->
            list.associate { (it.itemId to it.occurrenceDate) to it.toDomain() }
        }
    }

    val goalEvents: Flow<List<GoalEvent>> = dbHolder.activeDbFlow.flatMapLatest { db ->
        db.universalDao().observeGoalEvents().map { list -> list.map { it.toDomain() } }
    }

    val activePlan: Flow<StudyPlan?> = dbHolder.activeDbFlow.flatMapLatest { db ->
        db.universalDao().observeActivePlan().map { it?.toDomain() }
    }

    val dayOverridesMap: Flow<Map<String, DayOverride>> = dbHolder.activeDbFlow.flatMapLatest { db ->
        db.userDao().observeActiveDayOverrides().map { list -> list.associate { it.localDate to it.toDomain() } }
    }

    val activeErrorCards: Flow<List<ErrorCard>> = dbHolder.activeDbFlow.flatMapLatest { db ->
        db.userDao().observeActiveErrorCards().map { list -> list.map { it.toDomain() } }
    }

    val activeSessions: Flow<List<StudySession>> = dbHolder.activeDbFlow.flatMapLatest { db ->
        db.userDao().observeActiveStudySessions().map { list -> list.map { it.toDomain() } }
    }

    val activeMocks: Flow<List<MockResult>> = dbHolder.activeDbFlow.flatMapLatest { db ->
        db.userDao().observeActiveMockResults().map { list -> list.map { it.toDomain() } }
    }

    suspend fun ensureSeededFromEdition() {
        planSeeder.ensureSeededIfNeeded(dbHolder.realDb.universalDao())
        onWidgetRefresh(context)
    }

    suspend fun importPlanJson(rawJson: String): PlanManifest {
        val manifest = json.decodeFromString<PlanManifest>(rawJson)
        val dao = dbHolder.currentDb.universalDao()
        val existing = dao.getPlanById("personal_plan_main")
        if (existing?.checksum != manifest.checksum) {
            dao.replacePlanManifestAtomically(manifest)
            onWidgetRefresh(context)
        }
        return manifest
    }

    suspend fun upsertSubject(subject: Subject) {
        val now = System.currentTimeMillis()
        val final = subject.copy(
            createdAt = if (subject.createdAt == 0L) now else subject.createdAt,
            updatedAt = now,
        )
        dbHolder.currentDb.universalDao().upsertSubject(final.toEntity())
        enqueueSync(now)
    }

    suspend fun deleteSubject(subjectId: String) {
        val now = System.currentTimeMillis()
        dbHolder.currentDb.universalDao().softDeleteSubject(subjectId, now)
        enqueueSync(now)
    }

    suspend fun upsertStudyItem(item: StudyItem) {
        val now = System.currentTimeMillis()
        val final = item.copy(
            createdAt = if (item.createdAt == 0L) now else item.createdAt,
            updatedAt = now,
        )
        dbHolder.currentDb.universalDao().upsertStudyItem(final.toEntity())
        enqueueSync(now)
    }

    suspend fun deleteStudyItem(itemId: String) {
        val now = System.currentTimeMillis()
        dbHolder.currentDb.universalDao().softDeleteStudyItem(itemId, now)
        enqueueSync(now)
    }

    suspend fun updateItemStatus(itemId: String, status: StudyItemStatus) {
        val now = System.currentTimeMillis()
        val dao = dbHolder.currentDb.universalDao()
        val existing = dao.getStudyItemById(itemId)?.toDomain() ?: return
        dao.upsertStudyItem(existing.copy(status = status, updatedAt = now).toEntity())
        if (!existing.isRecurring) {
            val prev = dao.getCompletion(itemId, ItemCompletion.ONCE)?.toDomain()
            val next = com.bejonb.feature.plan.buildUpdatedCompletion(
                previous = prev,
                itemId = itemId,
                occurrenceKey = ItemCompletion.ONCE,
                completed = status == StudyItemStatus.DONE,
                addedMinutes = 0,
                nowMs = now,
            )
            dao.upsertCompletion(next.toEntity())
        }
        enqueueSync(now)
    }

    suspend fun toggleItemCompletion(
        itemId: String,
        occurrenceKey: String,
        completed: Boolean,
        addedMinutes: Int = 0,
    ) {
        val now = System.currentTimeMillis()
        val dao = dbHolder.currentDb.universalDao()
        val prev = dao.getCompletion(itemId, occurrenceKey)?.toDomain()
        val next = com.bejonb.feature.plan.buildUpdatedCompletion(
            previous = prev,
            itemId = itemId,
            occurrenceKey = occurrenceKey,
            completed = completed,
            addedMinutes = addedMinutes,
            nowMs = now,
        )
        dao.upsertCompletion(next.toEntity())
        if (occurrenceKey == ItemCompletion.ONCE) {
            dao.getStudyItemById(itemId)?.let { entity ->
                val currentStatus = runCatching { StudyItemStatus.valueOf(entity.status) }
                    .getOrDefault(StudyItemStatus.TODO)
                val nextStatus = com.bejonb.feature.plan.resolveItemStatusAfterCompletionToggle(
                    currentStatus = currentStatus,
                    completed = completed,
                )
                if (nextStatus != currentStatus) {
                    dao.upsertStudyItem(entity.copy(status = nextStatus.name, updatedAt = now))
                }
            }
        }
        enqueueSync(now)
    }

    suspend fun toggleItemCompletionWithUndo(
        itemId: String,
        occurrenceKey: String,
        completed: Boolean,
        addedMinutes: Int = 0,
    ): ToggleUndoState? {
        val now = System.currentTimeMillis()
        val db = dbHolder.currentDb
        val undo = db.withTransaction {
            val dao = db.universalDao()
            val prevEntity = dao.getStudyItemById(itemId) ?: return@withTransaction null
            val prevCompletion = dao.getCompletion(itemId, occurrenceKey)?.toDomain()
            val prevStatus = if (occurrenceKey == ItemCompletion.ONCE) {
                runCatching { StudyItemStatus.valueOf(prevEntity.status) }.getOrDefault(StudyItemStatus.TODO)
            } else {
                null
            }
            val next = com.bejonb.feature.plan.buildUpdatedCompletion(
                previous = prevCompletion,
                itemId = itemId,
                occurrenceKey = occurrenceKey,
                completed = completed,
                addedMinutes = addedMinutes,
                nowMs = now,
            )
            dao.upsertCompletion(next.toEntity())
            if (prevStatus != null) {
                val nextStatus = com.bejonb.feature.plan.resolveItemStatusAfterCompletionToggle(
                    currentStatus = prevStatus,
                    completed = completed,
                )
                if (nextStatus != prevStatus) {
                    dao.upsertStudyItem(prevEntity.copy(status = nextStatus.name, updatedAt = now))
                }
            }
            ToggleUndoState(
                itemId = itemId,
                occurrenceKey = occurrenceKey,
                previousCompletion = prevCompletion,
                previousStatus = prevStatus,
            )
        }
        if (undo != null) enqueueSync(now)
        return undo
    }

    suspend fun restoreToggleUndo(undo: ToggleUndoState) {
        val now = System.currentTimeMillis()
        val db = dbHolder.currentDb
        db.withTransaction {
            val dao = db.universalDao()
            val prevComp = undo.previousCompletion
            if (prevComp != null) {
                dao.upsertCompletion(prevComp.copy(updatedAt = now).toEntity())
            } else {
                dao.getCompletion(undo.itemId, undo.occurrenceKey)?.let { current ->
                    dao.upsertCompletion(current.copy(done = false, completedAt = null, deletedAt = now, updatedAt = now))
                }
            }
            if (undo.previousStatus != null) {
                dao.getStudyItemById(undo.itemId)?.let { entity ->
                    dao.upsertStudyItem(entity.copy(status = undo.previousStatus.name, updatedAt = now))
                }
            }
        }
        enqueueSync(now)
    }

    suspend fun applyBatchMove(
        requests: List<BatchMoveRequest>,
        idGenerator: () -> String = { "item-${UUID.randomUUID()}" },
    ): Result<BatchMoveUndoState> {
        if (requests.isEmpty()) return Result.failure(IllegalArgumentException("Empty batch"))
        val now = System.currentTimeMillis()
        val db = dbHolder.currentDb
        return runCatching {
            val undo = db.withTransaction {
                val dao = db.universalDao()
                val allCompletions = dao.getAllCompletions().associate { (it.itemId to it.occurrenceDate) to it.toDomain() }
                val previousItems = ArrayList<StudyItem>()
                val createdItemIds = ArrayList<String>()
                val previousCompletions = ArrayList<ItemCompletion>()
                val createdCompletionKeys = ArrayList<Pair<String, String>>()
                val seenIds = HashSet<String>()

                for (req in requests) {
                    val toDate = LocalDate.parse(req.toDate)
                    val fromDate = req.fromDate?.takeIf { it.isNotBlank() }?.let { LocalDate.parse(it) }
                    require(req.fromDate != req.toDate) { "Destination matches source date" }
                    require(seenIds.add(req.itemId)) { "Duplicate item in batch" }

                    val original = dao.getStudyItemById(req.itemId)?.toDomain()
                        ?: error("Task no longer exists")
                    require(original.deletedAt == null && !original.isArchived) { "Task is inactive" }

                    if (!original.isRecurring) {
                        previousItems += original
                        val moved = original.copy(
                            originalDate = original.originalDate ?: original.scheduledDate,
                            scheduledDate = req.toDate,
                            updatedAt = now,
                        )
                        dao.upsertStudyItem(moved.toEntity())
                    } else {
                        require(fromDate != null && RecurrenceEngine.occursOn(original, fromDate)) {
                            "Recurring occurrence has changed"
                        }
                        val allowed = PlanSections.availableMoveScopes(original, fromDate, toDate, allCompletions)
                        require(req.scope in allowed) { "Requested recurrence scope is not valid" }

                        previousItems += original
                        val edited = original.copy(scheduledDate = req.toDate)
                        val splitId = idGenerator()
                        val rows = RecurrenceEngine.applyScopedEdit(
                            original = original,
                            edited = edited,
                            occurrenceDate = fromDate,
                            scope = req.scope,
                            newItemId = splitId,
                            nowMs = now,
                        )
                        if (rows.size == 2) {
                            val updatedSeries = rows[0].copy(scheduledDate = original.scheduledDate)
                            val splitItem = rows[1].copy(
                                scheduledDate = req.toDate,
                                originalDate = original.originalDate ?: fromDate.toString(),
                                legacyTaskId = null,
                            )
                            createdItemIds += splitItem.id
                            dao.upsertStudyItem(updatedSeries.toEntity())
                            dao.upsertStudyItem(splitItem.toEntity())

                            if (req.scope == RecurrenceEditScope.THIS_ONLY) {
                                val oldKey = original.id to fromDate.toString()
                                val existingComp = allCompletions[oldKey]?.takeIf { it.deletedAt == null }
                                if (existingComp != null) {
                                    previousCompletions += existingComp
                                    createdCompletionKeys += splitItem.id to ItemCompletion.ONCE
                                    dao.upsertCompletion(existingComp.copy(deletedAt = now, updatedAt = now).toEntity())
                                    dao.upsertCompletion(
                                        existingComp.copy(
                                            itemId = splitItem.id,
                                            occurrenceDate = ItemCompletion.ONCE,
                                            updatedAt = now,
                                            deletedAt = null,
                                        ).toEntity(),
                                    )
                                }
                            }
                        } else {
                            val moved = rows.single().copy(
                                scheduledDate = req.toDate,
                                originalDate = original.originalDate ?: original.scheduledDate,
                            )
                            dao.upsertStudyItem(moved.toEntity())
                        }
                    }
                }
                BatchMoveUndoState(
                    previousItems = previousItems,
                    createdItemIds = createdItemIds,
                    previousCompletions = previousCompletions,
                    createdCompletionKeys = createdCompletionKeys,
                )
            }
            enqueueSync(now)
            undo
        }
    }

    suspend fun restoreBatchMove(undo: BatchMoveUndoState) {
        val now = System.currentTimeMillis()
        val db = dbHolder.currentDb
        db.withTransaction {
            val dao = db.universalDao()
            undo.createdItemIds.forEach { createdId ->
                dao.softDeleteStudyItem(createdId, now)
            }
            undo.previousItems.forEach { prev ->
                dao.upsertStudyItem(prev.copy(updatedAt = now).toEntity())
            }
            undo.createdCompletionKeys.forEach { (itemId, occKey) ->
                dao.getCompletion(itemId, occKey)?.let { current ->
                    dao.upsertCompletion(current.copy(deletedAt = now, updatedAt = now))
                }
            }
            undo.previousCompletions.forEach { prev ->
                dao.upsertCompletion(prev.copy(updatedAt = now).toEntity())
            }
        }
        enqueueSync(now)
    }

    suspend fun moveItemToDate(itemId: String, targetDate: String?) {
        val now = System.currentTimeMillis()
        val dao = dbHolder.currentDb.universalDao()
        val existing = dao.getStudyItemById(itemId)?.toDomain() ?: return
        val next = existing.copy(
            originalDate = existing.originalDate ?: existing.scheduledDate,
            scheduledDate = targetDate,
            updatedAt = now,
        )
        dao.upsertStudyItem(next.toEntity())
        enqueueSync(now)
    }

    suspend fun upsertGoalEvent(goal: GoalEvent) {
        val now = System.currentTimeMillis()
        val dao = dbHolder.currentDb.universalDao()
        if (goal.isPrimaryCountdown) {
            val all = dao.getAllGoalEvents().filter { it.deletedAt == null && it.id != goal.id && it.isPrimaryCountdown }
            if (all.isNotEmpty()) {
                dao.upsertGoalEvents(all.map { it.copy(isPrimaryCountdown = false, updatedAt = now) })
            }
        }
        val final = goal.copy(
            createdAt = if (goal.createdAt == 0L) now else goal.createdAt,
            updatedAt = now,
        )
        dao.upsertGoalEvent(final.toEntity())
        enqueueSync(now)
    }

    suspend fun deleteGoalEvent(goalId: String) {
        val now = System.currentTimeMillis()
        dbHolder.currentDb.universalDao().softDeleteGoalEvent(goalId, now)
        enqueueSync(now)
    }

    suspend fun updateDayCap(localDate: String, newCapMinutes: Int?) {
        val now = System.currentTimeMillis()
        val userDao = dbHolder.currentDb.userDao()
        val existing = userDao.getAllDayOverrides().firstOrNull { it.localDate == localDate }?.toDomain()
        val next = DayOverride(
            localDate = localDate,
            customCapMinutes = newCapMinutes,
            movedTasks = existing?.movedTasks ?: emptyMap(),
            updatedAt = now,
            deletedAt = null,
        )
        userDao.upsertDayOverride(next.toEntity())
        enqueueSync(now)
    }

    suspend fun logStudySession(session: StudySession) {
        val now = System.currentTimeMillis()
        val db = dbHolder.currentDb
        val finalItemId = session.itemId ?: session.taskId?.let { "plan_$it" }
        db.userDao().upsertStudySession(session.copy(itemId = finalItemId, updatedAt = now).toEntity())
        if (finalItemId != null) {
            val occKey = if (db.universalDao().getStudyItemById(finalItemId)?.recurrenceJson != null) {
                session.localDate
            } else {
                ItemCompletion.ONCE
            }
            val prev = db.universalDao().getCompletion(finalItemId, occKey)?.toDomain()
            db.universalDao().upsertCompletion(
                ItemCompletion(
                    itemId = finalItemId,
                    occurrenceDate = occKey,
                    done = prev?.done ?: false,
                    actualMinutes = (prev?.actualMinutes ?: 0) + session.durationMinutes,
                    completedAt = prev?.completedAt,
                    updatedAt = now,
                ).toEntity()
            )
        }
        enqueueSync(now)
    }

    suspend fun saveErrorCard(card: ErrorCard) {
        val now = System.currentTimeMillis()
        dbHolder.currentDb.userDao().upsertErrorCard(card.copy(updatedAt = now).toEntity())
        enqueueSync(now)
    }

    suspend fun reviewErrorCard(card: ErrorCard, rating: ReviewRating, today: LocalDate = LocalDate.now()) {
        val updated = Sm2Scheduler.review(card, rating, today, System.currentTimeMillis())
        dbHolder.currentDb.userDao().upsertErrorCard(updated.toEntity())
        enqueueSync(updated.updatedAt)
    }

    suspend fun deleteErrorCard(card: ErrorCard) {
        val now = System.currentTimeMillis()
        dbHolder.currentDb.userDao().upsertErrorCard(card.copy(updatedAt = now, deletedAt = now).toEntity())
        enqueueSync(now)
    }

    suspend fun restoreErrorCard(card: ErrorCard) {
        saveErrorCard(card.copy(deletedAt = null))
    }

    suspend fun saveMockResult(mock: MockResult) {
        val now = System.currentTimeMillis()
        dbHolder.currentDb.userDao().upsertMockResult(mock.copy(updatedAt = now).toEntity())
        enqueueSync(now)
    }

    suspend fun setDemoMode(enabled: Boolean) {
        dbHolder.setDemoMode(enabled)
        onWidgetRefresh(context)
    }

    suspend fun login(baseUrl: String, password: String): Boolean {
        val res = cloudSync.login(baseUrl, password)
        return res.isSuccess
    }

    suspend fun fetchExternalScore(): ExternalScoreSummary? {
        if (!externalScoreTracker.isEnabled) return null
        return externalScoreTracker.fetchLatestSummary().getOrNull()
    }

    private val syncPhase = MutableStateFlow<SyncPhase>(SyncPhase.Idle)
    private val activeSyncs = AtomicInteger(0)

    val syncStatus: Flow<SyncStatus> = combine(syncPhase, prefs.settings) { phase, st ->
        SyncStatus(
            phase = phase,
            lastSyncAt = normalizeEpochMs(st.lastSyncAt),
            isLoggedIn = cloudSync.isSupported && st.sessionCookie.isNotBlank(),
        )
    }

    suspend fun syncNow() {
        if (!cloudSync.isSupported || prefs.settings.first().isDemoMode) return
        activeSyncs.incrementAndGet()
        syncPhase.value = SyncPhase.Syncing
        var failure: Throwable? = null
        try {
            cloudSync.syncNow().getOrThrow()
            onWidgetRefresh(context)
        } catch (t: Throwable) {
            failure = t
            throw t
        } finally {
            val left = activeSyncs.decrementAndGet()
            val f = failure
            syncPhase.value = when {
                f != null && f !is kotlin.coroutines.cancellation.CancellationException ->
                    SyncPhase.Failed(f.message.orEmpty())
                left > 0 -> SyncPhase.Syncing
                else -> SyncPhase.Idle
            }
        }
    }

    private suspend fun enqueueSync(now: Long) {
        onWidgetRefresh(context)
        if (!cloudSync.isSupported || prefs.settings.first().isDemoMode) return
        dbHolder.realDb.userDao().markOutbox(SyncOutboxEntity(enqueuedAt = now))
        val req = OneTimeWorkRequestBuilder<SyncWorker>()
            .setInitialDelay(3, TimeUnit.SECONDS)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 10, TimeUnit.SECONDS)
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork(
            SyncWorker.UNIQUE_WORK_NAME,
            ExistingWorkPolicy.KEEP,
            req,
        )
    }
}
