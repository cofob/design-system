package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfResponsiveImage
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.hills

@Composable
fun ResponsiveImageExample() {
    CfResponsiveImage(hills(Color(0xFF7DD3FC), Color(0xFF166534)), "A lake between two hills")
}

@Composable
fun ResponsiveImageCaptionExample() {
    CfResponsiveImage(
        hills(Color(0xFFFDBA74), Color(0xFF475569), "m0 9 7-7 9 7"),
        "A ridge at sunset",
        caption = "The ridge from the south.",
    )
}

@Composable
fun ResponsiveImageDarkExample() {
    CfResponsiveImage(
        hills(Color(0xFF7DD3FC), Color(0xFF166534)),
        "The lake",
        darkImage = hills(Color(0xFF1E293B), Color(0xFF052E16)),
    )
}

@Composable
private fun forest() = hills(Color(0xFFBBF7D0), Color(0xFF15803D), "m1 9 3-7 3 7 2-5 3 5 2-6 2 6")

@Composable
fun ResponsiveImageFitExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        CfResponsiveImage(forest(), "A forest", Modifier.weight(1f), aspectRatio = 1f, caption = "Crop")
        CfResponsiveImage(
            forest(),
            "A forest",
            Modifier.weight(1f),
            aspectRatio = 1f,
            contentScale = ContentScale.Fit,
            caption = "Fit",
        )
    }
}

val ResponsiveImagePage = Page(
    "ResponsiveImage",
    listOf(
        Example("Basic") { ResponsiveImageExample() },
        Example("With a caption") { ResponsiveImageCaptionExample() },
        Example("Dark theme image") { ResponsiveImageDarkExample() },
        Example("Aspect ratio and fit") { ResponsiveImageFitExample() },
    ),
)
