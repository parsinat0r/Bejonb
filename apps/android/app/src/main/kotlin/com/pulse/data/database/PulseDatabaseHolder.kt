package com.pulse.data.database

import android.content.Context
import androidx.room.Room
import com.pulse.data.demo.DemoDataSeeder
import com.pulse.data.preferences.PulsePreferences
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext

class PulseDatabaseHolder(
    private val context: Context,
    private val prefs: PulsePreferences,
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val modeMutex = Mutex()
    private var appliedDemoMode: Boolean? = null

    val realDb: PulseDatabase by lazy {
        Room.databaseBuilder(context, PulseDatabase::class.java, "pulse.db")
            .addMigrations(PulseMigrations.MIGRATION_1_2, PulseMigrations.MIGRATION_2_3)
            .build()
    }

    val demoDb: PulseDatabase by lazy {
        Room.databaseBuilder(context, PulseDatabase::class.java, "pulse_demo.db")
            .addMigrations(PulseMigrations.MIGRATION_1_2, PulseMigrations.MIGRATION_2_3)
            .build()
    }

    private val _activeDb = MutableStateFlow(realDb)
    val activeDbFlow: StateFlow<PulseDatabase> = _activeDb.asStateFlow()

    /** True while seeding or swapping the active database, so UI can hold loading state. */
    private val _isSwitching = MutableStateFlow(true)
    val isSwitching: StateFlow<Boolean> = _isSwitching.asStateFlow()

    val currentDb: PulseDatabase
        get() = _activeDb.value

    init {
        scope.launch {
            prefs.settings
                .map { it.isDemoMode }
                .distinctUntilChanged()
                .collect { isDemo -> applyMode(isDemo) }
        }
    }

    private suspend fun applyMode(isDemo: Boolean) {
        modeMutex.withLock {
            val target = if (isDemo) demoDb else realDb
            if (appliedDemoMode == isDemo && _activeDb.value === target) {
                _isSwitching.value = false
                return
            }
            _isSwitching.value = true
            try {
                if (isDemo) {
                    withContext(Dispatchers.IO) { DemoDataSeeder.seedIfEmpty(demoDb) }
                }
                _activeDb.value = target
                appliedDemoMode = isDemo
            } finally {
                _isSwitching.value = false
            }
        }
    }

    suspend fun setDemoMode(enabled: Boolean) {
        _isSwitching.value = true
        prefs.setDemoMode(enabled)
        applyMode(enabled)
    }
}
