package dev.cofob.design.gallery.pages

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableDoubleStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfForm
import dev.cofob.design.CfNumberField
import dev.cofob.design.CfSize
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.label

@Composable
fun NumberFieldExample() {
    var guests by remember { mutableStateOf<Double?>(2.0) }
    CfNumberField(guests, { guests = it }, label = "Guests")
}

@Composable
fun NumberFieldRangeExample() {
    var port by remember { mutableStateOf<Double?>(8080.0) }
    CfNumberField(port, { port = it }, label = "Port", hint = "From 1024 to 65535.", min = 1024.0, max = 65535.0)
}

@Composable
fun NumberFieldStepExample() {
    var opacity by remember { mutableStateOf<Double?>(0.5) }
    var weight by remember { mutableStateOf<Double?>(2.35) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfNumberField(opacity, { opacity = it }, label = "Opacity", min = 0.0, max = 1.0, step = 0.1)
        CfNumberField(weight, { weight = it }, label = "Weight, kg", min = 0.0, step = null)
    }
}

@Composable
fun NumberFieldSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfSize.entries.forEach { size ->
            var count by remember { mutableStateOf<Double?>(1.0) }
            CfNumberField(count, { count = it }, label = size.label, size = size)
        }
    }
}

@Composable
fun NumberFieldStatesExample() {
    var copies by remember { mutableStateOf<Double?>(null) }
    val error = if (copies == null) "Enter the number of copies." else null
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfNumberField(copies, { copies = it }, label = "Copies", required = true, error = error)
        CfNumberField(5.0, {}, label = "Seats", enabled = false)
    }
}

@Composable
fun NumberFieldUnitExample() {
    var angle by remember { mutableStateOf<Double?>(45.0) }
    var width by remember { mutableStateOf<Double?>(210.0) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfNumberField(angle, { angle = it }, label = "Angle", unit = "°", step = 15.0)
        CfNumberField(
            width,
            { width = it },
            label = "Width",
            leading = { Icon(Icons.MoveHorizontal, contentDescription = null) },
            unit = "mm",
            showStepButtons = false,
        )
    }
}

@Composable
fun NumberFieldScrubExample() {
    var blur by remember { mutableStateOf<Double?>(12.0) }
    CfNumberField(blur, { blur = it }, label = "Blur", hint = "Drag the label.", unit = "px", scrub = true, min = 0.0)
}

@Composable
fun NumberFieldCalculateExample() {
    var width by remember { mutableStateOf<Double?>(320.0) }
    CfNumberField(
        width,
        { width = it },
        label = "Column width",
        hint = "Type 960/7 and press Done.",
        unit = "px",
        calculate = true,
        maxFractionDigits = 2,
        min = 0.0,
    )
}

@Composable
fun NumberFieldMixedExample() {
    var sizes by remember { mutableStateOf(listOf(12.0, 16.0, 20.0)) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfNumberField(
            sizes.first(),
            { size -> if (size != null) sizes = sizes.map { size } },
            label = "Font size of 3 layers",
            min = 1.0,
            mixed = sizes.distinct().size > 1,
            mixedLabel = "Different sizes",
        )
        Text("Layers: ${sizes.joinToString { it.toInt().toString() }}")
    }
}

@Composable
fun NumberFieldHistoryExample() {
    var radius by remember { mutableDoubleStateOf(8.0) }
    var history by remember { mutableStateOf(listOf(8.0)) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfNumberField(
            radius,
            { radius = it ?: 0.0 },
            label = "Radius",
            unit = "px",
            scrub = true,
            min = 0.0,
            max = 60.0,
            onValueCommit = { history = history + (it ?: 0.0) },
        )
        Box(Modifier.size(120.dp).border(2.dp, CofobTheme.colors.text, RoundedCornerShape(radius.dp)))
        CfButton(
            onClick = {
                history = history.dropLast(1)
                radius = history.last()
            },
            variant = CfButtonVariant.Secondary,
            enabled = history.size > 1,
        ) { Text("Undo (${history.size - 1})") }
    }
}

@Composable
fun NumberFieldPropertyPanelExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        listOf("X" to 1.25, "Y" to -12.5, "Z" to 0.0).forEach { (axis, start) ->
            var value by remember { mutableStateOf<Double?>(start) }
            CfNumberField(
                value,
                { value = it },
                Modifier.weight(1f).semantics { contentDescription = "Position $axis" },
                size = CfSize.Sm,
                leading = { Text(axis) },
                unit = "m",
                showStepButtons = false,
                scrub = true,
                calculate = true,
                step = 0.1,
                maxFractionDigits = 3,
            )
        }
    }
}

@Composable
fun NumberFieldTableRowExample() {
    var quantity by remember { mutableStateOf<Double?>(1.0) }
    CfTable(
        listOf("Notebook"),
        listOf(
            CfTableColumn("Product", width = 112.dp) { Text(it) },
            CfTableColumn("Quantity") {
                CfNumberField(
                    quantity,
                    { quantity = it },
                    Modifier.semantics { contentDescription = "Notebook quantity" },
                    size = CfSize.Sm,
                    min = 0.0,
                    decrementLabel = "Remove one notebook",
                    incrementLabel = "Add one notebook",
                )
            },
        ),
        label = "Cart",
        verticalAlignment = Alignment.CenterVertically,
    )
}

@Composable
fun NumberFieldFormExample() {
    var amount by remember { mutableStateOf<Double?>(null) }
    CfForm {
        CfNumberField(amount, { amount = it }, label = "Amount, €", min = 5.0, step = 5.0, required = true)
        CfButton(onClick = {}) { Text("Donate") }
    }
}

val NumberFieldPage = Page(
    "NumberField",
    listOf(
        Example("Basic") { NumberFieldExample() },
        Example("Range and hint") { NumberFieldRangeExample() },
        Example("Step") { NumberFieldStepExample() },
        Example("Sizes") { NumberFieldSizesExample() },
        Example("Error and disabled") { NumberFieldStatesExample() },
        Example("Unit") { NumberFieldUnitExample() },
        Example("Drag to change") { NumberFieldScrubExample() },
        Example("Calculations") { NumberFieldCalculateExample() },
        Example("Different values") { NumberFieldMixedExample() },
        Example("Undo history") { NumberFieldHistoryExample() },
        Example("Property panel") { NumberFieldPropertyPanelExample() },
        Example("In a table row") { NumberFieldTableRowExample() },
        Example("In a form") { NumberFieldFormExample() },
    ),
    control = true,
)
