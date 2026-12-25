package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfMediaGrid
import dev.cofob.design.CfMediaGridItem
import dev.cofob.design.CfMediaGridVariant
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.forest
import dev.cofob.design.gallery.lake
import dev.cofob.design.gallery.ridge

@Composable
fun MediaGridExample() {
    CfMediaGrid {
        CfMediaGridItem(ridge(), "A ridge at sunset")
        CfMediaGridItem(lake(), "A lake between two hills")
    }
}

@Composable
fun MediaGridCaptionsExample() {
    CfMediaGrid {
        CfMediaGridItem(forest(), "Green trees", caption = "Summer")
        CfMediaGridItem(ridge(), "An orange sky", caption = "Autumn")
    }
}

@Composable
fun MediaGridLinksExample() {
    var album by remember { mutableStateOf("none") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfMediaGrid {
            CfMediaGridItem(lake(), "Lakes", onClick = { album = "Lakes" })
            CfMediaGridItem(forest(), "Forests", onClick = { album = "Forests" })
        }
        Text("Album: $album")
    }
}

@Composable
fun MediaGridTilesExample() {
    val colors = mapOf(
        "Orange" to Color(0xFFFDBA74),
        "Green" to Color(0xFF86EFAC),
        "Blue" to Color(0xFF7DD3FC),
        "Purple" to Color(0xFFD8B4FE),
        "Red" to Color(0xFFFCA5A5),
    )
    CfMediaGrid(variant = CfMediaGridVariant.Tiles) {
        for ((name, color) in colors) CfMediaGridItem(ColorPainter(color), name)
    }
}

val MediaGridPage = Page(
    "MediaGrid",
    listOf(
        Example("Basic") { MediaGridExample() },
        Example("With captions") { MediaGridCaptionsExample() },
        Example("With links") { MediaGridLinksExample() },
        Example("Tiles") { MediaGridTilesExample() },
    ),
)
