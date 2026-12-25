package dev.cofob.examples.admin

import android.app.Application
import androidx.compose.runtime.getValue
import dev.cofob.examples.admin.server.Server
import dev.cofob.examples.admin.store.SettingsStorage
import dev.cofob.examples.admin.store.Store
import kotlinx.coroutines.MainScope

class AdminApp : Application() {
    val store by lazy {
        val scope = MainScope()
        Store(scope, Server(scope, clock), SettingsStorage(this))
    }
}
