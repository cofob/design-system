package dev.cofob.examples.admin

import androidx.compose.runtime.Composable
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.navigation3.runtime.NavBackStack
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.rememberNavBackStack
import dev.cofob.examples.admin.data.Deployment
import dev.cofob.examples.admin.data.Notification
import dev.cofob.examples.admin.data.NotificationKind
import dev.cofob.examples.admin.data.ServiceStatus
import dev.cofob.examples.admin.pages.service.Deployments
import dev.cofob.examples.admin.pages.service.Logs
import dev.cofob.examples.admin.pages.service.Variables
import dev.cofob.examples.admin.shell.Commands
import dev.cofob.examples.admin.store.Settings
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable

@Serializable
data object OverviewKey : NavKey

/** @property sort the name of a [ServiceSort]. */
@Serializable
data class ServicesKey(val status: ServiceStatus? = null, val sort: String? = null) : NavKey

enum class ServiceTab { Summary, Deployments, Logs, Variables, Settings }

@Serializable
data class ServiceKey(val id: String, val tab: ServiceTab = ServiceTab.Summary) : NavKey

@Serializable
data class DeploymentKey(val serviceId: String, val version: Int) : NavKey

@Serializable
data class BackupsKey(val serviceId: String? = null) : NavKey

@Serializable
data class MembersKey(val query: String = "", val access: Boolean = false) : NavKey

@Serializable
data object AccountKey : NavKey

/** Dialogs that several parts of the app open. */
enum class AppDialog { AddService, InviteMembers, ImportBackup, Commands, Shortcuts }

/** What is open. [backStack] starts with the overview. */
class Navigator(val backStack: NavBackStack<NavKey>, dialog: MutableState<AppDialog?>, private val scope: CoroutineScope) {
    var dialog by dialog

    /** Asks before unsaved changes are lost. Null if there are none. */
    var guard: (suspend () -> Boolean)? by mutableStateOf(null)

    val current: NavKey get() = backStack.last()

    /** Runs [action] if there are no unsaved changes, or if the person agrees to lose them. */
    fun leave(action: () -> Unit) {
        val guard = guard ?: return action()
        scope.launch {
            if (!guard()) return@launch
            this@Navigator.guard = null
            action()
        }
    }

    /** Goes to one of the main pages. The back gesture returns to the overview. */
    fun show(page: NavKey) = leave {
        while (backStack.size > 1) backStack.removeAt(backStack.lastIndex)
        if (page != OverviewKey) backStack.add(page)
    }

    /** Opens a page above the current one. */
    fun open(page: NavKey) = leave { if (page != current) backStack.add(page) }

    fun back() = leave { if (backStack.size > 1) backStack.removeAt(backStack.lastIndex) }

    fun openService(id: String) = open(ServiceKey(id))

    fun openDeployment(deployment: Deployment) = open(DeploymentKey(deployment.serviceId, deployment.version))

    fun open(notification: Notification) {
        val service = notification.serviceId
        when {
            service == null || notification.kind == NotificationKind.Backups -> show(BackupsKey(service))
            notification.version != null -> open(DeploymentKey(service, notification.version))
            else -> openService(service)
        }
    }

    /** Closes the pages of a service that does not exist now. */
    fun closeService(id: String) = leave {
        backStack.removeAll { it is ServiceKey && it.id == id || it is DeploymentKey && it.serviceId == id }
    }
}

@Composable
fun rememberNavigator(): Navigator {
    val backStack = rememberNavBackStack(OverviewKey)
    val dialog = rememberSaveable { mutableStateOf<AppDialog?>(null) }
    val scope = rememberCoroutineScope()
    return remember(backStack, dialog, scope) { Navigator(backStack, dialog, scope) }
}
