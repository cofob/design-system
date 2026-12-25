package dev.cofob.examples.admin.pages.services

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSerializable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfActionBar
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfDrawer
import dev.cofob.design.CfDropdownMenu
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfListbox
import dev.cofob.design.CfListboxItem
import dev.cofob.design.CfMenuItem
import dev.cofob.design.CfMenuItemType
import dev.cofob.design.CfSize
import dev.cofob.design.CofobTheme
import dev.cofob.design.cfHighlight
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.AppDialog
import dev.cofob.examples.admin.PageSearch
import dev.cofob.examples.admin.R
import dev.cofob.examples.admin.ServicesKey
import dev.cofob.examples.admin.components.AppIcon
import dev.cofob.examples.admin.components.Inline
import dev.cofob.examples.admin.components.LoadError
import dev.cofob.examples.admin.components.Loaded
import dev.cofob.examples.admin.components.MainAction
import dev.cofob.examples.admin.components.MutedText
import dev.cofob.examples.admin.components.Page
import dev.cofob.examples.admin.components.ServiceStatusText
import dev.cofob.examples.admin.components.Stack
import dev.cofob.examples.admin.components.runServiceAction
import dev.cofob.examples.admin.components.serviceMenu
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.store.ServiceColumn
import dev.cofob.examples.admin.store.Store
import dev.cofob.examples.admin.store.countServices
import dev.cofob.examples.admin.store.deleteServices
import dev.cofob.examples.admin.store.restartServices
import dev.cofob.examples.admin.store.setServicesRunning
import kotlinx.coroutines.launch

/** A table in a wide window, and a list on a phone. */
@Composable
fun ServicesPage(app: App, key: ServicesKey) {
    val store = app.store
    val resource = store.services.resource
    val query = rememberTextFieldState()
    var filter by rememberSerializable {
        mutableStateOf(ServiceFilter(key.status, sort = key.sort?.let(ServiceSort::valueOf) ?: ServiceSort.Name, ascending = key.sort == null))
    }
    var selected by rememberSaveable { mutableStateOf(emptySet<String>()) }
    // On a phone, a tap opens a service until the person starts a selection.
    var selecting by rememberSaveable { mutableStateOf(false) }
    val width = LocalWindowInfo.current.containerDpSize.width
    val table = width >= 840.dp

    val results = filter.apply(store.services.items, query.text.toString())
    // A filter hides rows. The actions must not change rows that nobody sees.
    val active = selected.filterTo(mutableSetOf()) { id -> results.any { it.id == id } }
    val endSelection = {
        selected = emptySet()
        selecting = false
    }
    BackHandler(selecting && !table, endSelection)

    Page(
        app,
        "Services",
        actions = { wide ->
            CfIconButton(
                store.services::load,
                "Load the services again",
                variant = CfButtonVariant.Ghost,
                loading = resource.loading && resource.data != null,
            ) { AppIcon(R.drawable.ic_refresh_cw) }
            MainAction(wide, "Add service") { app.navigator.dialog = AppDialog.AddService }
        },
        scrollable = false,
        footer = {
            if (!table && selecting) CfActionBar({ ServiceActions(app, active, endSelection) }) { Text("${active.size} selected") }
        },
    ) {
        if (resource.error != null) LoadError("The services did not load", resource.error, resource.loading, store.services::load)
        val empty = @Composable {
            CfEmptyState(
                "No services match the filters",
                action = {
                    CfButton({
                        filter = ServiceFilter(sort = filter.sort, ascending = filter.ascending)
                        query.clearText()
                    }, variant = CfButtonVariant.Secondary) { Text("Clear filters") }
                },
            )
        }
        if (table) {
            Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
                PageSearch(app, query, Modifier.weight(1f))
                ServiceFilterFields(filter, { filter = it }, Modifier.weight(1f))
            }
            if (resource.error == null || resource.data != null) {
                TableBar(app, active, results.size.takeIf { resource.data != null }, endSelection)
                ServicesBeside(app, results.takeIf { resource.data != null }, query.text.toString(), filter, { filter = it }, active, { selected = it }, empty)
            }
        } else {
            FilterBar(app, query, filter) { filter = it }
            Loaded("services", resource, store.services::load) {
                Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) {
                    MutedText(countServices(results.size))
                    CfButton({ if (selecting) endSelection() else selecting = true }, variant = CfButtonVariant.Ghost, size = CfSize.Sm) {
                        Text(if (selecting) "Cancel" else "Select")
                    }
                }
                if (results.isEmpty()) {
                    empty()
                } else {
                    ServiceList(app, results, query.text.toString(), active, selecting, { selected = it }, Modifier.weight(1f))
                }
            }
        }
    }
}

@Composable
private fun FilterBar(app: App, query: TextFieldState, filter: ServiceFilter, onChange: (ServiceFilter) -> Unit) {
    var open by rememberSaveable { mutableStateOf(false) }
    Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2), verticalAlignment = Alignment.Bottom) {
        PageSearch(app, query, Modifier.weight(1f))
        CfIconButton({ open = true }, "Filters", dot = filter.active, badgeLabel = "active") { AppIcon(R.drawable.ic_sliders_horizontal) }
    }
    if (open) CfDrawer({ open = false }, "Filters") { Stack { ServiceFilterFields(filter, onChange, order = true) } }
}

@Composable
private fun ServiceList(
    app: App,
    services: List<Service>,
    query: String,
    selected: Set<String>,
    selecting: Boolean,
    onSelectedChange: (Set<String>) -> Unit,
    modifier: Modifier,
) = CfListbox(
    services.map { service ->
        CfListboxItem(service.id, service.id, cfHighlight(service.description, query.trim()), trailing = { ServiceStatusText(app.store, service) })
    },
    selected,
    { ids -> if (selecting) onSelectedChange(ids) else ids.firstOrNull()?.let(app.navigator::openService) },
    "Services",
    modifier,
    multiple = selecting,
    menu = { id -> serviceMenu(services.first { it.id == id }) },
    onMenuSelect = { id, item -> app.runServiceAction(services.first { it.id == id }, item.id) },
)

/** Number of results, or the actions for the selected rows. */
@Composable
private fun TableBar(app: App, selected: Set<String>, count: Int?, onClear: () -> Unit) {
    Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) {
        if (selected.isEmpty()) {
            MutedText(if (count == null) "Loading" else countServices(count))
        } else {
            Inline {
                Text("${selected.size} selected")
                ServiceActions(app, selected, onClear)
                CfButton(onClear, variant = CfButtonVariant.Ghost, size = CfSize.Sm) { Text("Clear") }
            }
        }
        ColumnMenu(app.store)
    }
}

/** Shows and hides the columns of the table. */
@Composable
private fun ColumnMenu(store: Store) {
    var open by remember { mutableStateOf(false) }
    val visible = store.settings.serviceColumns
    Box {
        CfButton({ open = true }, variant = CfButtonVariant.Secondary, size = CfSize.Sm) { Text("Columns") }
        CfDropdownMenu(
            open,
            { open = false },
            ServiceColumn.entries.map { CfMenuItem(it.name, it.name, type = CfMenuItemType.Checkbox, checked = it in visible, keepOpen = true) },
            { item ->
                val column = ServiceColumn.valueOf(item.id)
                store.updateSettings { it.copy(serviceColumns = if (column in visible) visible - column else visible + column) }
            },
        )
    }
}

@Composable
private fun ServiceActions(app: App, selected: Set<String>, onDeleted: () -> Unit) {
    val store = app.store
    val scope = rememberCoroutineScope()
    val stop: () -> Unit = {
        scope.launch {
            val stops = app.confirm.ask(
                "Stop ${countServices(selected.size)}?",
                "${selected.joinToString()}: no requests and no jobs until the next start.",
                confirmLabel = "Stop",
            )
            if (stops) store.setServicesRunning(selected, false)
        }
    }

    @Composable
    fun Action(label: String, variant: CfButtonVariant = CfButtonVariant.Secondary, onClick: () -> Unit) =
        CfButton(onClick, variant = variant, size = CfSize.Sm, enabled = selected.isNotEmpty()) { Text(label) }
    Action("Start") { store.setServicesRunning(selected, true) }
    Action("Stop", onClick = stop)
    Action("Restart") { store.restartServices(selected) }
    Action("Delete", CfButtonVariant.Danger) {
        store.deleteServices(selected)
        onDeleted()
    }
}
