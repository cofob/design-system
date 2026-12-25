package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Grid
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Sample

@Composable
fun GridExample() {
    val space = CofobTheme.metrics.space4
    Grid({
        repeat(3) { column(1.fr) }
        gap(space)
    }) {
        listOf("Drafts", "Sent", "Archived").forEach { Sample(it, Modifier.fillMaxWidth()) }
    }
}

@Composable
fun GridColumnWidthExample() {
    val gap = Arrangement.spacedBy(CofobTheme.metrics.space4)
    LazyVerticalGrid(
        GridCells.Adaptive(minSize = 128.dp),
        Modifier.height(160.dp),
        horizontalArrangement = gap,
        verticalArrangement = gap,
    ) {
        items(listOf("January", "February", "March", "April")) { Sample(it) }
    }
}

val GridPage = Page(
    "Grid",
    listOf(
        Example("Basic") { GridExample() },
        Example("Column width") { GridColumnWidthExample() },
    ),
)
