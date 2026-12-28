package com.bejonb.di

import com.bejonb.data.ai.AiKeyStore
import com.bejonb.data.ai.AiProposalExecutor
import com.bejonb.data.ai.ByokAiClient
import com.bejonb.data.ai.BejonbAiContextBuilder
import com.bejonb.data.backup.BackupManager
import com.bejonb.data.calendar.AndroidCalendarContractRepository
import com.bejonb.data.calendar.DeviceCalendarRepository
import com.bejonb.data.database.BejonbDatabaseHolder
import com.bejonb.data.network.BejonbApiClient
import com.bejonb.data.preferences.BejonbPreferences
import com.bejonb.data.sync.BejonbRepository
import com.bejonb.data.update.AppUpdateChecker
import com.bejonb.feature.ai.AiAssistantViewModel
import com.bejonb.feature.analytics.AnalyticsViewModel
import com.bejonb.feature.calendar.CalendarViewModel
import com.bejonb.feature.errors.ErrorsViewModel
import com.bejonb.feature.plan.PlanViewModel
import com.bejonb.feature.settings.SettingsViewModel
import com.bejonb.feature.today.TodayViewModel
import com.bejonb.system.DistractionTracker
import com.bejonb.system.ErrorAttachmentStore
import com.bejonb.system.BejonbAudioEngine
import com.bejonb.widget.BejonbWidgetUpdater
import io.ktor.client.engine.okhttp.OkHttp
import org.koin.android.ext.koin.androidContext
import org.koin.core.module.dsl.viewModel
import org.koin.dsl.module

val appModule = module {
    single { BejonbPreferences(androidContext()) }
    single { BejonbDatabaseHolder(androidContext(), get()) }
    single { BackupManager(get(), androidContext(), get()) }
    single { BejonbApiClient(OkHttp.create()) }
    single { DistractionTracker(androidContext()) }
    single { ErrorAttachmentStore(androidContext()) }
    single { BejonbAudioEngine(androidContext()) }
    single<DeviceCalendarRepository> { AndroidCalendarContractRepository(androidContext()) }
    single { AiKeyStore(androidContext()) }
    single { ByokAiClient(OkHttp.create()) }
    single { BejonbAiContextBuilder(get()) }
    single { AiProposalExecutor(get()) }
    single { AppUpdateChecker(androidContext()) }
    single {
        BejonbRepository(
            context = androidContext(),
            dbHolder = get(),
            prefs = get(),
            planSeeder = get(),
            cloudSync = get(),
            externalScoreTracker = get(),
            onWidgetRefresh = { ctx -> BejonbWidgetUpdater.updateAll(ctx) },
        )
    }

    viewModel { TodayViewModel(androidContext(), get(), get(), get(), get(), get(), get()) }
    viewModel { PlanViewModel(get(), get(), get(), get()) }
    viewModel { ErrorsViewModel(get(), get()) }
    viewModel { AnalyticsViewModel(get(), get(), get(), get(), get()) }
    viewModel { SettingsViewModel(androidContext(), get(), get(), get(), get(), get(), get(), get(), get(), get()) }
    viewModel { AiAssistantViewModel(get(), get(), get(), get()) }
    viewModel { CalendarViewModel(get(), get(), get()) }
}
