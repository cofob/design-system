package dev.cofob.design.gallery.pages

import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import dev.cofob.design.CfFieldset
import dev.cofob.design.CfRadio
import dev.cofob.design.CfSwatch
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun SwatchExample() {
    CfSwatch(listOf(Color(0xFF8B5A2B)), "Walnut")
}

private val themes = listOf(
    "Paper" to listOf(Color(0xFFFAFAFA), Color(0xFFD4D4D8), Color(0xFFC2410C)),
    "Night" to listOf(Color(0xFF18181B), Color(0xFF3F3F46), Color(0xFF38BDF8)),
    "Forest" to listOf(Color(0xFFDCFCE7), Color(0xFF166534), Color(0xFFFACC15)),
)

@Composable
fun SwatchOptionsExample() {
    var theme by remember { mutableStateOf("Paper") }
    CfFieldset("Keycaps", Modifier.selectableGroup()) {
        themes.forEach { (name, colors) ->
            CfRadio(theme == name, { theme = name }) { CfSwatch(colors, name) }
        }
    }
}

val SwatchPage = Page(
    "Swatch",
    listOf(
        Example("Basic") { SwatchExample() },
        Example("Options") { SwatchOptionsExample() },
    ),
)
