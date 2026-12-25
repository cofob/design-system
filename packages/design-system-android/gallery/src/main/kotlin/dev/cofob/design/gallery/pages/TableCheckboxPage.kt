package dev.cofob.design.gallery.pages

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.CfTableSelection
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun TableCheckboxExample() {
    var selected by remember { mutableStateOf(emptySet<String>()) }
    CfTable(
        listOf("Ada", "Grace", "Linus"),
        listOf(CfTableColumn("Name") { Text(it) }),
        label = "Members",
        selection = CfTableSelection(selected, { selected = it }, "Select all members", { it != "Linus" }) { "Select $it" },
    )
}

val TableCheckboxPage = Page(
    "TableCheckbox",
    listOf(
        Example("Basic") { TableCheckboxExample() },
    ),
)
