package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfBadge
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfDensity
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfIconButtonSize
import dev.cofob.design.CfSize
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.CfTone
import dev.cofob.design.CofobDensity
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page

private class Item(val name: String, val value: String)

/** Columns with a name and a value. */
private fun columns(name: String, value: String, numeric: Boolean = false) = listOf(
    CfTableColumn<Item>(name) { Text(it.name) },
    CfTableColumn(value, numeric = numeric) { Text(it.value) },
)

@Composable
fun TableExample() {
    val packages = listOf(Item("CSS", "18 KB"), Item("React", "24 KB"), Item("Svelte", "21 KB"))
    CfTable(packages, columns("Package", "Size"), label = "Package sizes")
}

@Composable
fun TableCompactExample() {
    val limits = listOf(Item("Upload size", "5 MB"), Item("Requests per minute", "60"))
    CofobDensity(CfDensity.Compact) {
        CfTable(limits, columns("Limit", "Value"), label = "Server limits", striped = false)
    }
}

@Composable
fun TableHeaderExample() {
    val regions = listOf(Item("Europe", "24 ms"), Item("Asia", "81 ms"))
    CfTable(regions, columns("Region", "Latency"), label = "Regions", mutedHeader = true)
}

@Composable
fun TableCaptionExample() {
    val items = listOf(Item("Storage", "€12"), Item("Traffic", "€4"))
    CfTable(items, columns("Item", "Price"), label = "Invoice", caption = "Invoice for June")
}

@Composable
fun TableNumericExample() {
    val costs = listOf(Item("Storage", "€1,112.40"), Item("Traffic", "€94.05"))
    CfTable(costs, columns("Item", "Price", numeric = true), label = "Costs")
}

@Composable
fun TableWidthExample() {
    val versions = listOf("Chrome" to "114", "Edge" to "114", "Firefox" to "125", "Safari" to "17")
    val columns = listOf(CfTableColumn<String>("Feature") { Text(it) }) +
        versions.map { (browser, version) -> CfTableColumn(browser) { Text(version) } }
    CfTable(listOf("Popover"), columns, label = "Browser support", minWidth = 720.dp)
}

@Composable
fun TableHeightExample() {
    val ports = listOf(
        Item("SSH", "22"),
        Item("DNS", "53"),
        Item("HTTP", "80"),
        Item("HTTPS", "443"),
        Item("PostgreSQL", "5432"),
        Item("Redis", "6379"),
        Item("Prometheus", "9090"),
    )
    CfTable(ports, columns("Service", "Port", numeric = true), label = "Ports", modifier = Modifier.heightIn(max = 224.dp))
}

@Composable
fun TableActionsExample() {
    class Deployment(val branch: String, val status: String, val tone: CfTone)
    val deployments = listOf(Deployment("main", "Live", CfTone.Success), Deployment("search", "Failed", CfTone.Danger))
    CfTable(
        deployments,
        listOf(
            CfTableColumn("Branch") { Text(it.branch) },
            CfTableColumn("Status") { CfBadge(it.status, tone = it.tone) },
            CfTableColumn("Actions", width = 88.dp) {
                CfIconButton({}, "Delete ${it.branch}", variant = CfButtonVariant.Ghost, size = CfIconButtonSize.Sm) {
                    Icon(Icons.Trash2, contentDescription = null)
                }
            },
        ),
        label = "Deployments",
        minWidth = 0.dp,
        verticalAlignment = Alignment.CenterVertically,
    )
}

@Composable
fun TableDetailsExample() {
    val services = listOf(Item("search", "Finds pages by their text"), Item("mail", "Sends the invoices"))
    CfTable(
        services,
        listOf(
            CfTableColumn("Service") {
                Text(it.name)
                Text(it.value, color = CofobTheme.colors.textMuted, fontWeight = FontWeight.Normal)
            },
            CfTableColumn("Actions", width = 120.dp) {
                CfButton(
                    {},
                    Modifier.semantics { contentDescription = "Restart ${it.name}" },
                    variant = CfButtonVariant.Secondary,
                    size = CfSize.Sm,
                ) { Text("Restart") }
            },
        ),
        label = "Services",
        verticalAlignment = Alignment.CenterVertically,
    )
}

@Composable
fun TableCurrentExample() {
    val services = listOf(Item("search", "Running"), Item("mail", "Degraded"), Item("images", "Running"))
    CfTable(services, columns("Service", "Status"), label = "Services", current = { it.name == "mail" })
}

@Composable
fun TableLargeExample() {
    val rows = remember { List(10_000) { Item("Row ${it + 1}", "${(it * 37) % 1000} ms") } }
    CfTable(
        rows,
        columns("Request", "Time", numeric = true),
        label = "Requests",
        modifier = Modifier.height(280.dp),
        key = { it.name },
    )
}

val TablePage = Page(
    "Table",
    listOf(
        Example("Basic") { TableExample() },
        Example("Compact") { TableCompactExample() },
        Example("Muted header") { TableHeaderExample() },
        Example("Caption") { TableCaptionExample() },
        Example("Numbers") { TableNumericExample() },
        Example("Minimum width") { TableWidthExample() },
        Example("Maximum height") { TableHeightExample() },
        Example("Status and actions") { TableActionsExample() },
        Example("Details and controls") { TableDetailsExample() },
        Example("Current row") { TableCurrentExample() },
        Example("10,000 rows") { TableLargeExample() },
    ),
)
