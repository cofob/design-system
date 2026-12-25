package dev.cofob.examples.admin.components

import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.cofob.design.CfDropdownMenu
import dev.cofob.design.CfMenuEntry
import dev.cofob.design.CfMenuGroup
import dev.cofob.design.CfMenuItem
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.BackupsKey
import dev.cofob.examples.admin.R
import dev.cofob.examples.admin.ServiceKey
import dev.cofob.examples.admin.ServiceTab
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.ServiceStatus
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.pages.service.Logs
import dev.cofob.examples.admin.pages.service.Variables
import dev.cofob.examples.admin.store.createBackup
import dev.cofob.examples.admin.store.deleteServices
import dev.cofob.examples.admin.store.restartServices
import dev.cofob.examples.admin.store.setServicesRunning

fun serviceMenu(service: Service): List<CfMenuEntry> {
    val running = service.status == ServiceStatus.Running
    return listOf(
        CfMenuGroup("pages", items = listOf(CfMenuItem("logs", "Logs"), CfMenuItem("variables", "Variables"))),
        CfMenuGroup(
            "actions",
            items = listOf(
                CfMenuItem("deploy", "Deploy"),
                CfMenuItem("restart", "Restart", enabled = running),
                CfMenuItem("toggle", if (running) "Stop" else "Start"),
                CfMenuItem("backup", "Back up now"),
            ),
        ),
        CfMenuGroup("danger", items = listOf(CfMenuItem("delete", "Delete", destructive = true))),
    )
}

fun App.runServiceAction(service: Service, action: String) {
    val id = service.id
    when (action) {
        "logs" -> navigator.open(ServiceKey(id, ServiceTab.Logs))

        "variables" -> navigator.open(ServiceKey(id, ServiceTab.Variables))

        "deploy" -> deploy(id)

        "restart" -> store.restartServices(setOf(id))

        "toggle" -> store.setServicesRunning(setOf(id), service.status != ServiceStatus.Running)

        "backup" -> store.createBackup(id) { navigator.show(BackupsKey(id)) }

        "delete" -> {
            navigator.closeService(id)
            store.deleteServices(setOf(id))
        }
    }
}

/** Actions for one service, in the table and on its page. */
@Composable
fun ServiceMenuButton(app: App, service: Service) = MenuButton("Actions for ${service.id}", serviceMenu(service)) { app.runServiceAction(service, it.id) }

/** A button with three dots and its menu. */
@Composable
fun MenuButton(label: String, items: List<CfMenuEntry>, onSelect: (CfMenuItem) -> Unit) {
    var open by remember { mutableStateOf(false) }
    Box {
        IconAction(label, R.drawable.ic_ellipsis_vertical) { open = true }
        CfDropdownMenu(open, { open = false }, items, onSelect)
    }
}
