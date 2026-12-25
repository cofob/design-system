package dev.cofob.examples.admin.pages

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfLink
import dev.cofob.design.CfMeter
import dev.cofob.design.CfSparkline
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.AppDialog
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.ServicesKey
import dev.cofob.examples.admin.components.Columns
import dev.cofob.examples.admin.components.DeploymentTimeline
import dev.cofob.examples.admin.components.Incidents
import dev.cofob.examples.admin.components.Loaded
import dev.cofob.examples.admin.components.MainAction
import dev.cofob.examples.admin.components.Page
import dev.cofob.examples.admin.components.Section
import dev.cofob.examples.admin.components.Stack
import dev.cofob.examples.admin.components.TrafficChart
import dev.cofob.examples.admin.data.MEMORY_LIMIT
import dev.cofob.examples.admin.data.Region
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.data.requestsPerDay
import dev.cofob.examples.admin.data.sumHours
import dev.cofob.examples.admin.data.total
import dev.cofob.examples.admin.pages.services.ServiceSort
import dev.cofob.examples.admin.store.Store

private const val STORAGE_LIMIT = 200_000_000_000
private const val SERVICE_LIMIT = 60
private const val MEMBER_LIMIT = 15
private const val BUSIEST = 8

@Composable
fun OverviewPage(app: App) {
    val store = app.store
    Page(app, "Overview", actions = { wide -> MainAction(wide, "Add service") { app.navigator.dialog = AppDialog.AddService } }) {
        Columns(
            listOf(
                { Section("Incidents") { Loaded("incidents", store.incidents) { Incidents(app, it) } } },
                { Section("Quotas") { Quotas(store) } },
                { Section("Requests by region in 24 hours") { Loaded("services", store.services) { Regions(it) } } },
                {
                    Section(
                        "Recent deployments",
                        actions = { CfLink("By service", { app.navigator.show(ServicesKey(sort = ServiceSort.Deployed.name)) }) },
                    ) { Loaded("deployments", store.deployments) { DeploymentTimeline(app, it, limit = 10, showService = true) } }
                },
            ),
        ) {
            Loaded("services", store.services) { services ->
                KeyFigures(services, store.deployments.items)
                Section("Requests by hour") { TrafficChart(remember(services) { sumHours(services) }) }
                Section("Busiest services in 24 hours") { BusiestServices(app, services.sortedByDescending { it.requestsPerDay }.take(BUSIEST)) }
            }
        }
    }
}

@Composable
private fun Regions(services: List<Service>) = Stack {
    val format = LocalFormat.current
    val all = services.sumOf { it.requestsPerDay }.coerceAtLeast(1)
    for (region in Region.entries) {
        val requests = services.filter { it.region == region }.sumOf { it.requestsPerDay }
        CfMeter(requests.toFloat(), label = region.name, max = all.toFloat(), valueLabel = format.number(requests))
    }
}

@Composable
private fun Quotas(store: Store) = Stack {
    val format = LocalFormat.current
    Loaded("services", store.services) { services ->
        QuotaMeter("Services", services.size.toLong(), SERVICE_LIMIT.toLong()) { format.number(it) }
        QuotaMeter("Memory", services.sumOf { it.instances * it.memory }.toLong(), MEMORY_LIMIT.toLong()) { format.memory(it.toInt()) }
    }
    Loaded("backups", store.backups) { list -> QuotaMeter("Backups", list.sumOf { it.size }, STORAGE_LIMIT) { format.bytes(it) } }
    Loaded("members", store.members) { QuotaMeter("Members", it.size.toLong(), MEMBER_LIMIT.toLong()) { count -> format.number(count) } }
}

@Composable
private fun QuotaMeter(label: String, value: Long, max: Long, text: @Composable (Long) -> String) = CfMeter(
    value.toFloat(),
    label = label,
    max = max.toFloat(),
    low = max * 0.8f,
    high = max * 0.95f,
    optimum = 0f,
    valueLabel = "${text(value)} of ${text(max)}",
)

@Composable
private fun BusiestServices(app: App, services: List<Service>) {
    val format = LocalFormat.current
    CfTable(
        services,
        listOf(
            CfTableColumn("Service", 1.6f) { CfLink(it.id, { app.navigator.openService(it.id) }) },
            CfTableColumn("Region") { Text(it.region.name) },
            CfTableColumn("Requests", numeric = true) { Text(format.number(it.requestsPerDay)) },
            CfTableColumn("Errors", numeric = true) { Text(format.percent(total(it.hours.takeLast(24)).errorRate)) },
            CfTableColumn("Latency", numeric = true) { Text("${format.number(it.latency)} ms") },
            CfTableColumn("Traffic", width = 136.dp) { TrafficLine(it) },
        ),
        "Busiest services",
        Modifier.heightIn(max = 640.dp),
        minWidth = 640.dp,
        striped = false,
        mutedHeader = true,
        verticalAlignment = Alignment.CenterVertically,
    )
}

/** Requests of the last day, for a table. */
@Composable
fun TrafficLine(service: Service) = CfSparkline(
    service.hours.takeLast(24).map { it.requests.toFloat() },
    "Requests of ${service.id} in the last 24 hours",
    Modifier.fillMaxWidth().height(24.dp),
)
