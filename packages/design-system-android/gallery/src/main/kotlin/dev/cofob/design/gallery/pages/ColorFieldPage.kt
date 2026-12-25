package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfColorField
import dev.cofob.design.CfForm
import dev.cofob.design.CfSize
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.label

@Composable
fun ColorFieldExample() {
    var accent by remember { mutableStateOf<Color?>(Color(0xFF0EA5E9)) }
    CfColorField(accent, { accent = it }, label = "Accent")
}

private val sizeColors =
    mapOf(CfSize.Sm to Color(0xFF16A34A), CfSize.Md to Color(0xFFCA8A04), CfSize.Lg to Color(0xFFDC2626))

@Composable
fun ColorFieldSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        sizeColors.forEach { (size, start) ->
            var color by remember { mutableStateOf<Color?>(start) }
            CfColorField(color, { color = it }, label = size.label, size = size)
        }
    }
}

@Composable
fun ColorFieldStatesExample() {
    var border by remember { mutableStateOf<Color?>(null) }
    var text by remember { mutableStateOf<Color?>(Color(0xFFD4D4D8)) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfColorField(border, { border = it }, label = "Border", hint = "Leave it empty for no border.")
        CfColorField(text, { text = it }, label = "Text", error = "The contrast with the background is too low.")
        CfColorField(Color(0xFFFAFAFA), {}, label = "Background", enabled = false)
    }
}

@Composable
fun ColorFieldStateExample() {
    var color by remember { mutableStateOf<Color?>(Color(0xFF7C3AED)) }
    var changes by remember { mutableIntStateOf(0) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfColorField(color, { color = it }, label = "Label color", required = true, onValueCommit = { changes++ })
        Text("Label", color = color ?: CofobTheme.colors.text)
        Text("Finished changes: $changes")
    }
}

@Composable
fun ColorFieldTableRowExample() {
    var color by remember { mutableStateOf<Color?>(Color(0xFF0284C7)) }
    CfTable(
        listOf("Visitors"),
        listOf(
            CfTableColumn("Series", width = 112.dp) { Text(it) },
            CfTableColumn("Color") {
                CfColorField(
                    color,
                    { color = it },
                    Modifier.semantics { contentDescription = "Visitors" },
                    size = CfSize.Sm,
                    pickerLabel = "Choose a color",
                )
            },
        ),
        label = "Series",
        verticalAlignment = Alignment.CenterVertically,
    )
}

@Composable
fun ColorFieldFormExample() {
    var color by remember { mutableStateOf<Color?>(null) }
    CfForm {
        CfColorField(color, { color = it }, label = "Brand color", required = true)
        CfButton(onClick = {}) { Text("Save") }
    }
}

val ColorFieldPage = Page(
    "ColorField",
    listOf(
        Example("Basic") { ColorFieldExample() },
        Example("Sizes") { ColorFieldSizesExample() },
        Example("Hint, error, and disabled") { ColorFieldStatesExample() },
        Example("State") { ColorFieldStateExample() },
        Example("In a table row") { ColorFieldTableRowExample() },
        Example("In a form") { ColorFieldFormExample() },
    ),
    control = true,
)
