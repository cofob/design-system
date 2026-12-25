package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import dev.cofob.design.CfCodeBlock
import dev.cofob.design.CfFigure
import dev.cofob.design.CfFigureCaptionPosition
import dev.cofob.design.CfResponsiveImage
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.hills

@Composable
fun FigureExample() {
    CfFigure(caption = "The ridge at sunset.") {
        CfResponsiveImage(hills(Color(0xFFFDBA74), Color(0xFF475569), "m0 9 7-7 9 7"), "A dark ridge under an orange sky")
    }
}

@Composable
fun FigureCreditExample() {
    CfFigure(number = "1", caption = "The lake in July.", credit = "Photo: Ada Lovelace") {
        CfResponsiveImage(hills(Color(0xFF7DD3FC), Color(0xFF166534)), "A lake between two hills")
    }
}

@Composable
fun FigureLabelExample() {
    CfFigure(
        label = "Listing",
        number = "2a",
        caption = "Start the server.",
        captionPosition = CfFigureCaptionPosition.Top,
    ) {
        CfCodeBlock("npm start", language = "bash")
    }
}

val FigurePage = Page(
    "Figure",
    listOf(
        Example("Basic") { FigureExample() },
        Example("Number and credit") { FigureCreditExample() },
        Example("Label and caption position") { FigureLabelExample() },
    ),
)
