package dev.cofob.design.gallery.pages

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import dev.cofob.design.CfButton
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

private fun columns(name: String, value: String) = listOf(
    CfTableColumn<Pair<String, String>>(name) { Text(it.first) },
    CfTableColumn(value) { Text(it.second) },
)

@Composable
fun TableEmptyExample() {
    CfTable(emptyList(), columns("Name", "Size"), label = "Files") { Text("No files") }
}

@Composable
fun TableEmptyActionExample() {
    CfTable(emptyList(), columns("Name", "Role"), label = "Users") {
        CfEmptyState(
            "No users",
            description = "Users that you invite appear here.",
            action = { CfButton(onClick = {}) { Text("Invite user") } },
        )
    }
}

val TableEmptyPage = Page(
    "TableEmpty",
    listOf(
        Example("Basic") { TableEmptyExample() },
        Example("With an action") { TableEmptyActionExample() },
    ),
)
