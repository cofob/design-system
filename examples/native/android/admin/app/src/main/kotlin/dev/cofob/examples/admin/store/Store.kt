package dev.cofob.examples.admin.store

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import dev.cofob.design.CfToast
import dev.cofob.design.CfToastAction
import dev.cofob.design.CfToastState
import dev.cofob.design.CfTone
import dev.cofob.examples.admin.components.tone
import dev.cofob.examples.admin.data.LogLine
import dev.cofob.examples.admin.data.Variable
import dev.cofob.examples.admin.server.ApiError
import dev.cofob.examples.admin.server.Server
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds

/** The state of the app. It lives as long as the process, because deployments continue while no screen is open. */
class Store(val scope: CoroutineScope, private val server: Server, private val storage: SettingsStorage) {
    var settings by mutableStateOf(storage.load())
        private set

    val services = ServerList(this) { services }
    val deployments = ServerList(this) { deployments }
    val members = ServerList(this) { members }
    val access = ServerList(this) { access }
    val backups = ServerList(this) { backups }
    val incidents = ServerList(this) { incidents }
    val notifications = ServerList(this) { notifications }

    /** Messages for the toasts of the open screen. */
    val messages = Channel<CfToastState.() -> Unit>(Channel.UNLIMITED)

    /** The variables that are open, with their changes. */
    var variables: VariablesForm? by mutableStateOf(null)

    val import = ImportForm(this)

    init {
        for (list in listOf(services, deployments, members, access, backups, incidents, notifications)) list.load()
    }

    fun updateSettings(change: (Settings) -> Settings) {
        settings = change(settings)
        storage.save(settings)
    }

    /** All requests go through this function. Replace it with calls to your API. */
    suspend fun <T> request(handler: Server.() -> T): T {
        delay(settings.delay.toLong())
        if (settings.failing) throw ApiError("The server returned 503.")
        return server.handler()
    }

    suspend fun loadLog(serviceId: String, after: Long?): List<LogLine> = request { getLog(serviceId, after) }

    suspend fun loadVariables(serviceId: String): List<Variable> = request { getVariables(serviceId) }

    suspend fun saveVariables(serviceId: String, variables: List<Variable>) = request { setVariables(serviceId, variables) }

    fun show(
        title: String,
        description: String? = null,
        tone: CfTone = CfTone.Neutral,
        action: CfToastAction? = null,
        duration: Duration = 5.seconds,
    ) {
        messages.trySend { show(title, description, tone, action, duration) }
    }

    /** Shows a message while [task] runs, and then its result. */
    fun track(pending: String, success: String, failure: String, action: CfToastAction? = null, task: suspend () -> Unit) {
        val shown = CompletableDeferred<CfToast>()
        messages.trySend { shown.complete(show(pending, action = action, pending = true)) }
        scope.launch {
            val error = try {
                task()
                null
            } catch (error: ApiError) {
                error
            }
            shown.await().apply {
                title = if (error == null) success else failure
                description = error?.message
                tone = if (error == null) CfTone.Success else CfTone.Danger
                this.pending = false
            }
        }
    }

    /** Runs an action that has no place for its error, and shows the error in a message. */
    fun runSafely(failure: String, action: suspend () -> Unit) {
        scope.launch {
            try {
                action()
            } catch (error: ApiError) {
                show(failure, error.message, CfTone.Danger)
            }
        }
    }
}
