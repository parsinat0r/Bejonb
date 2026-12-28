package com.bejonb

import android.app.Application
import com.bejonb.di.appModule
import com.bejonb.di.editionModule
import com.bejonb.system.ReminderWorker
import org.koin.android.ext.koin.androidContext
import org.koin.androidx.workmanager.koin.workManagerFactory
import org.koin.core.context.GlobalContext
import org.koin.core.context.startKoin

class BejonbApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        if (GlobalContext.getOrNull() == null) {
            startKoin {
                androidContext(this@BejonbApplication)
                workManagerFactory()
                modules(appModule, editionModule)
            }
        }
        ReminderWorker.schedule(this)
    }
}
