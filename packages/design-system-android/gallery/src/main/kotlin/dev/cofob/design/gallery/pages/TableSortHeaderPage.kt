package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfSize
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.CfTableSort
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

private class File(val name: String, val size: Int)

@Composable
fun TableSortHeaderExample() {
    val files = listOf(File("notes.md", 12), File("photo.jpg", 840), File("report.pdf", 310))
    var sort by remember { mutableStateOf(CfTableSort("name")) }
    val sorted = if (sort.column == "size") files.sortedBy { it.size } else files.sortedBy { it.name }
    CfTable(
        if (sort.ascending) sorted else sorted.reversed(),
        listOf(
            CfTableColumn("Name", sortKey = "name") { Text(it.name) },
            CfTableColumn("Size", numeric = true, sortKey = "size") { Text("${it.size} KB") },
        ),
        label = "Files",
        sort = sort,
        onSortChange = { sort = it },
    )
}

@Composable
fun TableSortHeaderDatesExample() {
    val releases = listOf(
        "1.10" to LocalDate.of(2026, 11, 2),
        "1.9" to LocalDate.of(2026, 6, 20),
        "1.2" to LocalDate.of(2025, 12, 9),
    )
    val format = DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.UK)
    var sort by remember { mutableStateOf(CfTableSort("date", ascending = false)) }
    CfTable(
        if (sort.ascending) releases.reversed() else releases,
        listOf(
            CfTableColumn("Version") { Text(it.first) },
            CfTableColumn("Date", sortKey = "date") { Text(it.second.format(format)) },
        ),
        label = "Releases",
        sort = sort,
        onSortChange = { sort = it },
    )
}

@Composable
fun TableSortHeaderNoneExample() {
    val queue = listOf(File("Import", 4), File("Backup", 12), File("Report", 1))
    var sort by remember { mutableStateOf<CfTableSort?>(null) }
    val sorted = if (sort == null) queue else queue.sortedBy { it.size }
    CfTable(
        if (sort?.ascending == false) sorted.reversed() else sorted,
        listOf(
            CfTableColumn("Task") { Text(it.name) },
            CfTableColumn("Minutes", numeric = true, sortKey = "minutes") { Text("${it.size}") },
        ),
        label = "Queue",
        sort = sort,
        onSortChange = { sort = it },
    )
    CfButton({ sort = null }, Modifier.padding(top = 8.dp), variant = CfButtonVariant.Secondary, size = CfSize.Sm) { Text("Queue order") }
}

val TableSortHeaderPage = Page(
    "TableSortHeader",
    listOf(
        Example("Basic") { TableSortHeaderExample() },
        Example("Dates") { TableSortHeaderDatesExample() },
        Example("Without an order") { TableSortHeaderNoneExample() },
    ),
)
