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
import dev.cofob.design.CfTableSelection
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap

@Composable
fun TableSelectionExample() {
    val files = listOf("notes.md", "photo.jpg", "report.pdf")
    var selected by remember { mutableStateOf(setOf("photo.jpg")) }
    CfTable(
        files,
        listOf(CfTableColumn("Name") { Text(it) }),
        label = "Files",
        selection = CfTableSelection(selected, { selected = it }, "Select all files") { "Select $it" },
    )
}

@Composable
fun TableSelectionActionsExample() {
    var branches by remember { mutableStateOf(listOf("search", "table", "upload")) }
    var selected by remember { mutableStateOf(emptySet<String>()) }
    val remove = {
        branches = branches - selected
        selected = emptySet()
    }
    Wrap {
        CfButton(remove, enabled = selected.isNotEmpty(), variant = CfButtonVariant.Danger, size = CfSize.Sm) { Text("Delete") }
        Text("${selected.size} selected")
    }
    CfTable(
        branches,
        listOf(CfTableColumn("Name") { Text(it) }),
        label = "Branches",
        modifier = Modifier.padding(top = 8.dp),
        selection = CfTableSelection(selected, { selected = it }, "Select all branches") { "Select $it" },
    )
}

val TableSelectionPage = Page(
    "TableSelection",
    listOf(
        Example("Basic") { TableSelectionExample() },
        Example("Actions for selected rows") { TableSelectionActionsExample() },
    ),
)
