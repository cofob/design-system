package dev.cofob.design.gallery.pages

import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfCheckbox
import dev.cofob.design.CfCombobox
import dev.cofob.design.CfDateField
import dev.cofob.design.CfFieldLayout
import dev.cofob.design.CfFieldRow
import dev.cofob.design.CfFieldset
import dev.cofob.design.CfForm
import dev.cofob.design.CfNumberField
import dev.cofob.design.CfOption
import dev.cofob.design.CfSelect
import dev.cofob.design.CfSize
import dev.cofob.design.CfSlider
import dev.cofob.design.CfSwitch
import dev.cofob.design.CfTextField
import dev.cofob.design.CfTextarea
import dev.cofob.design.CfTimeField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import java.time.LocalDate
import java.time.LocalTime

private val rooms = listOf(CfOption("living", "Living"), CfOption("storage", "Storage"))

@Composable
fun FieldLayoutExample() {
    var room by remember { mutableStateOf("living") }
    var windows by remember { mutableStateOf<Double?>(2.0) }
    var heating by remember { mutableStateOf(true) }
    CfFieldLayout {
        CfTextField(rememberTextFieldState("Kitchen"), label = "Name")
        CfSelect(rooms, room, { room = it }, label = "Room type")
        CfNumberField(windows, { windows = it }, label = "Windows", min = 0.0)
        CfSwitch(heating, { heating = it }, label = "Heating")
    }
}

@Composable
fun FieldLayoutLabelWidthExample() {
    var date by remember { mutableStateOf<LocalDate?>(LocalDate.of(2026, 8, 1)) }
    var time by remember { mutableStateOf<LocalTime?>(LocalTime.of(9, 30)) }
    CfFieldLayout(labelWidth = 80.dp) {
        CfDateField(date, { date = it }, label = "Date")
        CfTimeField(time, { time = it }, label = "Time")
    }
}

private val languages = listOf(CfOption("de", "German"), CfOption("en", "English"))

@Composable
fun FieldLayoutMessagesExample() {
    var language by remember { mutableStateOf<String?>(null) }
    var read by remember { mutableStateOf(false) }
    CfFieldLayout {
        CfTextField(rememberTextFieldState("guide"), label = "Address", hint = "Part of the URL.")
        CfTextField(rememberTextFieldState("ada@"), label = "Email", error = "Enter an email address.")
        CfCombobox(languages, language, { language = it }, label = "Language", hint = "The language of the text.")
        CfTextarea(
            rememberTextFieldState(),
            label = "Summary",
            hint = "For search results.",
            maxLength = 160,
            showCount = true,
        )
        CfCheckbox(read, { read = it }, label = "I read the rules", error = "Read the rules first.")
    }
}

@Composable
fun FieldLayoutFormExample() {
    CfForm {
        CfFieldLayout {
            CfTextField(rememberTextFieldState(), label = "Company", required = true)
            CfFieldset("Invoice address") {
                CfTextField(rememberTextFieldState(), label = "Street")
                CfTextField(rememberTextFieldState(), label = "City")
            }
        }
        CfButton(onClick = {}) { Text("Save") }
    }
}

private val alignments = listOf(CfOption("start", "Start"), CfOption("center", "Center"))

@Composable
fun FieldLayoutPropertiesExample() {
    var width by remember { mutableStateOf<Double?>(320.0) }
    var height by remember { mutableStateOf<Double?>(80.0) }
    var alignment by remember { mutableStateOf("start") }
    var opacity by remember { mutableFloatStateOf(80f) }
    var visible by remember { mutableStateOf(true) }
    var locked by remember { mutableStateOf(false) }
    val sm = CfSize.Sm
    CfFieldLayout {
        CfFieldRow("Size") {
            val part = Modifier.weight(1f)
            CfNumberField(width, { width = it }, part.named("Width"), size = sm, showStepButtons = false)
            CfNumberField(height, { height = it }, part.named("Height"), size = sm, showStepButtons = false)
        }
        CfSelect(alignments, alignment, { alignment = it }, label = "Align", size = sm)
        CfSlider(opacity, { opacity = it }, label = "Opacity")
        CfFieldRow("State") {
            CfCheckbox(visible, { visible = it }, label = "Visible", size = sm)
            CfCheckbox(locked, { locked = it }, label = "Locked", size = sm)
        }
    }
}

private fun Modifier.named(name: String) = semantics { contentDescription = name }

val FieldLayoutPage = Page(
    "FieldLayout",
    listOf(
        Example("Basic") { FieldLayoutExample() },
        Example("Label width") { FieldLayoutLabelWidthExample() },
        Example("Hints and errors") { FieldLayoutMessagesExample() },
        Example("In a form") { FieldLayoutFormExample() },
        Example("Property panel") { FieldLayoutPropertiesExample() },
    ),
)
