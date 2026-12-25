package dev.cofob.design.gallery.pages

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfFigure
import dev.cofob.design.CfLightbox
import dev.cofob.design.CfLightboxImage
import dev.cofob.design.CfLightboxLabels
import dev.cofob.design.CfMediaGrid
import dev.cofob.design.CfMediaGridItem
import dev.cofob.design.CfResponsiveImage
import dev.cofob.design.cfLightboxLabels
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.forest
import dev.cofob.design.gallery.lake
import dev.cofob.design.gallery.ridge

@Composable
fun LightboxExample() {
    Photos(
        CfLightboxImage("Green hills under a blue sky") { lake() },
        CfLightboxImage("Fir trees in a row") { forest() },
        CfLightboxImage("A dark ridge under an orange sky") { ridge() },
    )
}

@Composable
fun LightboxCaptionsExample() {
    Photos(
        CfLightboxImage("Fir trees in a row", "The forest in May") { forest() },
        CfLightboxImage("A dark ridge under an orange sky", "The ridge at sunset") { ridge() },
    )
}

@Composable
fun LightboxFigureExample() {
    var open by rememberSaveable { mutableStateOf<Int?>(null) }
    val alt = "A dark ridge under an orange sky"
    CfFigure(number = "1", caption = "The ridge at sunset") {
        CfResponsiveImage(ridge(), alt, Modifier.clickable(onClickLabel = "Open the image") { open = 0 })
    }
    CfLightbox(listOf(CfLightboxImage(alt, "The ridge at sunset") { ridge() }), open, { open = it })
}

@Composable
fun LightboxControlledExample() {
    var index by rememberSaveable { mutableStateOf<Int?>(null) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfButton({ index = 0 }, variant = CfButtonVariant.Secondary) { Text("View photos") }
        Text("Open image: ${index?.plus(1) ?: "none"}")
    }
    val images = listOf(
        CfLightboxImage("A dark ridge under an orange sky") { ridge() },
        CfLightboxImage("Green hills under a blue sky") { lake() },
    )
    CfLightbox(images, index, { index = it })
}

@Composable
fun LightboxLabelsExample() {
    Photos(
        CfLightboxImage("Grüne Hügel") { lake() },
        CfLightboxImage("Tannen") { forest() },
        labels = CfLightboxLabels("Bildansicht", "Schließen", "Vorheriges Bild", "Nächstes Bild"),
    )
}

/** Small images that open the viewer. */
@Composable
private fun Photos(vararg images: CfLightboxImage, labels: CfLightboxLabels = cfLightboxLabels()) {
    var open by rememberSaveable { mutableStateOf<Int?>(null) }
    CfMediaGrid {
        images.forEachIndexed { index, image ->
            CfMediaGridItem(image.image(), image.contentDescription, caption = image.caption, onClick = { open = index })
        }
    }
    CfLightbox(images.toList(), open, { open = it }, labels)
}

val LightboxPage = Page(
    "Lightbox",
    listOf(
        Example("Basic") { LightboxExample() },
        Example("With captions") { LightboxCaptionsExample() },
        Example("In a figure") { LightboxFigureExample() },
        Example("Controlled") { LightboxControlledExample() },
        Example("Labels") { LightboxLabelsExample() },
    ),
)
