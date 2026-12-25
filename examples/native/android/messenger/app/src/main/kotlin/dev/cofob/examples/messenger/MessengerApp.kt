package dev.cofob.examples.messenger

import android.app.Application
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import dev.cofob.examples.messenger.store.FileStore
import dev.cofob.examples.messenger.store.Messenger
import dev.cofob.examples.messenger.store.Storage
import kotlinx.coroutines.Deferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.async
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File

class MessengerApp : Application() {
    private val scope = MainScope()
    val notifications by lazy { Notifications(this) }

    /** The state of the app. Reading the messages takes a moment. */
    val messenger: Deferred<Messenger> by lazy {
        scope.async {
            val storage = Storage(File(filesDir, "messenger.json"))
            val state = withContext(Dispatchers.IO) { storage.load(clock.millis()) }
            Messenger(state, storage, FileStore(this@MessengerApp), scope, ::isConnected, notifications::show)
        }
    }

    /** Saves the last changes, because the system can stop the process. */
    fun save() {
        scope.launch { messenger.await().save() }
    }

    private fun isConnected(): Boolean {
        val manager = getSystemService(ConnectivityManager::class.java)
        return manager.getNetworkCapabilities(manager.activeNetwork)?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true
    }
}
