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
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

private val columns = listOf(
    CfTableColumn<Pair<String, String>>("Name") { Text(it.first) },
    CfTableColumn("Size", numeric = true) { Text(it.second) },
)

@Composable
fun TableSkeletonExample() {
    CfTable(emptyList(), columns, label = "Files", loadingRows = 3)
}

@Composable
fun TableSkeletonLoadExample() {
    var loading by remember { mutableStateOf(true) }
    CfTable(
        listOf("June" to "€16", "July" to "€18"),
        columns,
        label = "Invoices",
        loadingRows = if (loading) 2 else 0,
        loadingLabel = "Loading invoices",
    )
    CfButton({ loading = !loading }, Modifier.padding(top = 8.dp), variant = CfButtonVariant.Secondary, size = CfSize.Sm) {
        Text(if (loading) "Show data" else "Show loading")
    }
}

val TableSkeletonPage = Page(
    "TableSkeleton",
    listOf(
        Example("Basic") { TableSkeletonExample() },
        Example("Loading and data") { TableSkeletonLoadExample() },
    ),
)
