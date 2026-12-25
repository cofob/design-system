package dev.cofob.examples.admin.pages.services

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfHighlight
import dev.cofob.design.CfLink
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.CfTableSelection
import dev.cofob.design.CfTableSort
import dev.cofob.design.CfTypography
import dev.cofob.design.CofobTheme
import dev.cofob.examples.admin.Ago
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.components.RecentDeployments
import dev.cofob.examples.admin.components.Section
import dev.cofob.examples.admin.components.ServiceDetails
import dev.cofob.examples.admin.components.ServiceMenuButton
import dev.cofob.examples.admin.components.ServiceStatusText
import dev.cofob.examples.admin.components.Stack
import dev.cofob.examples.admin.components.TrafficChart
import dev.cofob.examples.admin.data.Region
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.data.requestsPerDay
import dev.cofob.examples.admin.pages.TrafficLine
import dev.cofob.examples.admin.store.ServiceColumn

/** The table, and in a very wide window the service of one row beside it. */
@Composable
fun ColumnScope.ServicesBeside(
    app: App,
    services: List<Service>?,
    query: String,
    filter: ServiceFilter,
    onFilterChange: (ServiceFilter) -> Unit,
    selected: Set<String>,
    onSelectedChange: (Set<String>) -> Unit,
    empty: @Composable () -> Unit,
) = BoxWithConstraints(Modifier.weight(1f)) {
    val beside = maxWidth >= 1400.dp
    var previewId by rememberSaveable { mutableStateOf<String?>(null) }
    val preview = if (beside) services?.find { it.id == previewId } ?: services?.firstOrNull() else null
    val open = { service: Service -> if (beside) previewId = service.id else app.navigator.openService(service.id) }
    val columns = serviceColumns(app, query, open)
    val table = @Composable { modifier: Modifier ->
        CfTable(
            services.orEmpty(),
            columns,
            "Services",
            modifier,
            key = { it.id },
            minWidth = 480.dp + 112.dp * app.store.settings.serviceColumns.size,
            striped = false,
            mutedHeader = true,
            verticalAlignment = Alignment.CenterVertically,
            current = { it.id == preview?.id },
            sort = CfTableSort(filter.sort.name, filter.ascending),
            onSortChange = { onFilterChange(filter.copy(sort = ServiceSort.valueOf(it.column), ascending = it.ascending)) },
            selection = CfTableSelection(
                services.orEmpty().filterTo(mutableSetOf()) { it.id in selected },
                { rows -> onSelectedChange(rows.mapTo(mutableSetOf()) { it.id }) },
                "Select all services",
            ) { "Select ${it.id}" },
            loadingRows = if (services == null) 12 else 0,
            loadingLabel = "Loading services",
            empty = empty,
        )
    }
    if (preview == null) {
        table(Modifier)
    } else {
        Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space4)) {
            table(Modifier.weight(2f))
            Stack(Modifier.weight(1f).verticalScroll(rememberScrollState())) { key(preview.id) { Preview(app, preview) } }
        }
    }
}

@Composable
private fun Preview(app: App, service: Service) {
    Section(service.id, actions = { CfLink("Open", { app.navigator.openService(service.id) }) }) {
        ServiceStatusText(app.store, service)
        TrafficChart(service.hours)
    }
    ServiceDetails(app, service)
    RecentDeployments(app, service)
}

@Composable
private fun serviceColumns(app: App, query: String, onOpen: (Service) -> Unit): List<CfTableColumn<Service>> {
    val format = LocalFormat.current
    val name = CfTableColumn<Service>("Name", 2f, sortKey = ServiceSort.Name.name) { service ->
        Column {
            CfLink(service.id, { onOpen(service) })
            CompositionLocalProvider(LocalContentColor provides CofobTheme.colors.textMuted, LocalTextStyle provides CfTypography.textSm) {
                CfHighlight(service.description, query.trim())
            }
        }
    }
    val status = CfTableColumn<Service>("Status", sortKey = ServiceSort.Status.name) { ServiceStatusText(app.store, it) }
    val others = app.store.settings.serviceColumns.sorted().map { column ->
        val sort = ServiceSort.entries.find { it.name == column.name }?.name
        val numeric = column == ServiceColumn.Requests || column == ServiceColumn.Latency
        CfTableColumn<Service>(column.name, numeric = numeric, sortKey = sort) { service ->
            when (column) {
                ServiceColumn.Type -> Text(service.type.label)
                ServiceColumn.Region -> Text(service.region.name)
                ServiceColumn.Requests -> Text(format.number(service.requestsPerDay))
                ServiceColumn.Traffic -> TrafficLine(service)
                ServiceColumn.Latency -> Text("${format.number(service.latency)} ms")
                ServiceColumn.Deployed -> if (service.version == 0) Text("never") else Ago(service.deployedAt)
            }
        }
    }
    val actions = CfTableColumn<Service>("Actions", width = 96.dp) { ServiceMenuButton(app, it) }
    return listOf(name, status) + others + actions
}
