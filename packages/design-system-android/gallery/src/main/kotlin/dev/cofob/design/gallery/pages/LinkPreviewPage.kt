package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfLinkPreview
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun LinkPreviewExample() {
    CfLinkPreview(
        "Ten short walks",
        onClick = {},
        description = "Routes of one to two hours that start at a station.",
        site = "walks.example",
    )
}

@Composable
fun LinkPreviewImageExample() {
    CfLinkPreview("North gate", onClick = {}, site = "Map", image = map())
}

@Composable
private fun map(): Painter {
    val image = remember {
        ImageVector.Builder(defaultWidth = 320.dp, defaultHeight = 160.dp, viewportWidth = 16f, viewportHeight = 8f)
            .addPath(addPathNodes("M0 0h16v8H0"), fill = SolidColor(Color(0xFFD9F99D)))
            .addPath(addPathNodes("M0 6 9 3l7 1M7 0l2 8"), stroke = SolidColor(Color.White), strokeLineWidth = 1f)
            .build()
    }
    return rememberVectorPainter(image)
}

val LinkPreviewPage = Page(
    "LinkPreview",
    listOf(
        Example("Basic") { LinkPreviewExample() },
        Example("Picture") { LinkPreviewImageExample() },
    ),
)
