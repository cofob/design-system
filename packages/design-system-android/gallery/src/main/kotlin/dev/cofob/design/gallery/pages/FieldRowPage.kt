package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfCheckbox
import dev.cofob.design.CfDateField
import dev.cofob.design.CfFieldLayout
import dev.cofob.design.CfFieldRow
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfNumberField
import dev.cofob.design.CfTextField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import java.time.LocalDate

@Composable
private fun RowScope.NumberPart(name: String, initial: Double) {
    var value by remember { mutableStateOf<Double?>(initial) }
    val modifier = Modifier.weight(1f).semantics { contentDescription = name }
    CfNumberField(value, { value = it }, modifier, showStepButtons = false)
}

@Composable
private fun RowScope.DatePart(name: String, day: Int) {
    var value by remember { mutableStateOf<LocalDate?>(LocalDate.of(2026, 8, day)) }
    CfDateField(value, { value = it }, Modifier.weight(1f).semantics { contentDescription = name })
}

@Composable
private fun RowScope.Part(name: String, value: String) {
    CfTextField(rememberTextFieldState(value), Modifier.weight(1f).semantics { contentDescription = name })
}

@Composable
fun FieldRowExample() {
    CfFieldRow("Size in centimeters") {
        NumberPart("Width", 80.0)
        NumberPart("Height", 200.0)
    }
}

@Composable
fun FieldRowActionExample() {
    CfFieldRow(
        "Seed",
        action = {
            CfIconButton(onClick = {}, label = "New seed", variant = CfButtonVariant.Ghost) {
                Icon(Icons.RotateCcw, contentDescription = null)
            }
        },
    ) {
        Part("Seed", "4821")
    }
}

@Composable
fun FieldRowMessagesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfFieldRow("Trip", hint = "First and last day.") {
            DatePart("First day", 1)
            DatePart("Last day", 9)
        }
        CfFieldRow("Stay", error = "The last day is before the first day.") {
            DatePart("Arrival", 4)
            DatePart("Departure", 2)
        }
    }
}

@Composable
fun FieldRowLayoutExample() {
    var read by remember { mutableStateOf(true) }
    var write by remember { mutableStateOf(false) }
    CfFieldLayout {
        CfTextField(rememberTextFieldState("Photos"), label = "Folder")
        CfFieldRow("Position") {
            Part("Position X", "0")
            Part("Position Y", "1.5")
            Part("Position Z", "4")
        }
        CfFieldRow("Access") {
            CfCheckbox(read, { read = it }, label = "Read")
            CfCheckbox(write, { write = it }, label = "Write")
        }
    }
}

val FieldRowPage = Page(
    "FieldRow",
    listOf(
        Example("Basic") { FieldRowExample() },
        Example("Button at the end") { FieldRowActionExample() },
        Example("Hint and error") { FieldRowMessagesExample() },
        Example("In a field layout") { FieldRowLayoutExample() },
    ),
)
