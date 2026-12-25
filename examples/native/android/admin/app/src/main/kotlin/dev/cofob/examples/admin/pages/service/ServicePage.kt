package dev.cofob.examples.admin.pages.service

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import dev.cofob.design.CfButton
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfNavItem
import dev.cofob.design.CfSize
import dev.cofob.design.CfTabNav
import dev.cofob.design.CfTone
import dev.cofob.design.CfUptimeBar
import dev.cofob.design.CfUptimePeriod
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.ServiceKey
import dev.cofob.examples.admin.ServiceTab
import dev.cofob.examples.admin.ServicesKey
import dev.cofob.examples.admin.components.Columns
import dev.cofob.examples.admin.components.Incidents
import dev.cofob.examples.admin.components.Loaded
import dev.cofob.examples.admin.components.Page
import dev.cofob.examples.admin.components.RecentDeployments
import dev.cofob.examples.admin.components.Section
import dev.cofob.examples.admin.components.ServiceDetails
import dev.cofob.examples.admin.components.ServiceMenuButton
import dev.cofob.examples.admin.components.ServiceStatusText
import dev.cofob.examples.admin.components.TrafficChart
import dev.cofob.examples.admin.data.DeploymentStatus
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.server.MINUTE
import dev.cofob.examples.admin.store.Settings

@Composable
fun ServicePage(app: App, key: ServiceKey) {
    val id = key.id
    val store = app.store
    var tab by rememberSaveable { mutableStateOf(key.tab) }
    val service = store.services.items.find { it.id == id }
    val deploying = store.deployments.items.any { it.serviceId == id && it.status == DeploymentStatus.Running }

    Page(
        app,
        id,
        onBack = app.navigator::back,
        status = { if (service != null) ServiceStatusText(store, service) },
        actions = { wide ->
            if (service != null) {
                CfButton({ app.deploy(id, open = true) }, size = if (wide) CfSize.Md else CfSize.Sm, enabled = !deploying) { Text("Deploy") }
                ServiceMenuButton(app, service)
            }
        },
        // These lists scroll themselves.
        scrollable = tab != ServiceTab.Logs && tab != ServiceTab.Deployments,
        footer = { if (service != null && tab == ServiceTab.Variables) VariablesBar(app, id) },
    ) {
        Loaded("service", store.services) {
            if (service == null) {
                CfEmptyState(
                    "No service with the name $id",
                    action = { CfButton({ app.navigator.show(ServicesKey()) }) { Text("All services") } },
                )
            } else {
                CfTabNav(
                    ServiceTab.entries.map { item -> CfNavItem(item.name, item == tab) { app.navigator.leave { tab = item } } },
                    label = "Pages of $id",
                )
                when (tab) {
                    ServiceTab.Summary -> Columns(listOf({ ServiceDetails(app, service) }, { RecentDeployments(app, service) })) { Summary(app, service) }
                    ServiceTab.Deployments -> Deployments(app, service, Modifier.weight(1f, fill = false))
                    ServiceTab.Logs -> Logs(app, service, Modifier.weight(1f))
                    ServiceTab.Variables -> Variables(app, id)
                    ServiceTab.Settings -> Settings(app, service)
                }
            }
        }
    }
}

@Composable
private fun Summary(app: App, service: Service) {
    val format = LocalFormat.current
    val incidents = app.store.incidents.items.filter { it.serviceId == service.id }
    val downtime = service.uptime.sumOf { it.downtimeMinutes }
    val periods = service.uptime.map { (time, minutes) ->
        val label = format.day(time)
        when {
            minutes == 0 -> CfUptimePeriod(label, "Available", CfTone.Success)
            minutes < 30 -> CfUptimePeriod(label, "Short interruption", CfTone.Warning, format.duration(minutes * MINUTE))
            else -> CfUptimePeriod(label, "Interruption", CfTone.Danger, format.duration(minutes * MINUTE))
        }
    }
    if (incidents.isNotEmpty()) Section("Incidents") { Incidents(app, incidents) }
    Section("Availability in 90 days") {
        CfUptimeBar(periods, service.id, valueLabel = format.percent(1 - downtime / (service.uptime.size * 24.0 * 60)))
    }
    Section("Requests by hour") { TrafficChart(service.hours) }
}
