package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfCheckboxGroup
import dev.cofob.design.CfForm
import dev.cofob.design.CfOption
import dev.cofob.design.CfOrientation
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

private val channels = listOf(CfOption("email", "Email"), CfOption("push", "Push"), CfOption("sms", "SMS"))

@Composable
fun CheckboxGroupExample() {
    var selected by remember { mutableStateOf(setOf("email")) }
    CfCheckboxGroup(channels, selected, { selected = it }, label = "Notifications")
}

private val scopes = listOf(
    CfOption("read", "Read", description = "List and download files."),
    CfOption("write", "Write", description = "Upload and delete files."),
)

@Composable
fun CheckboxGroupDescriptionsExample() {
    var selected by remember { mutableStateOf(emptySet<String>()) }
    CfCheckboxGroup(
        scopes,
        selected,
        { selected = it },
        label = "Token access",
        description = "You can change this later.",
    )
}

private val days = listOf(CfOption("mon", "Mon"), CfOption("wed", "Wed"), CfOption("fri", "Fri"))

@Composable
fun CheckboxGroupHorizontalExample() {
    var selected by remember { mutableStateOf(emptySet<String>()) }
    CfCheckboxGroup(days, selected, { selected = it }, label = "Days", orientation = CfOrientation.Horizontal)
}

private val regions = listOf("Amsterdam", "Frankfurt", "Helsinki", "Singapore", "Sydney", "Tokyo").map { CfOption(it, it) }

@Composable
fun CheckboxGroupColumnsExample() {
    var selected by remember { mutableStateOf(emptySet<String>()) }
    CfCheckboxGroup(regions, selected, { selected = it }, label = "Regions", minColumnWidth = 128.dp)
}

private val formats = listOf(CfOption("csv", "CSV"), CfOption("json", "JSON"))
private val addons = listOf(CfOption("backup", "Backups"), CfOption("support", "Support", enabled = false))

@Composable
fun CheckboxGroupDisabledExample() {
    var selected by remember { mutableStateOf(emptySet<String>()) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfCheckboxGroup(formats, setOf("csv"), {}, label = "Export", enabled = false)
        CfCheckboxGroup(addons, selected, { selected = it }, label = "Add-ons")
    }
}

private val toppings = listOf(CfOption("cheese", "Cheese"), CfOption("olives", "Olives"))

@Composable
fun CheckboxGroupValidationExample() {
    var selected by remember { mutableStateOf(emptySet<String>()) }
    CfForm {
        CfCheckboxGroup(
            toppings,
            selected,
            { selected = it },
            label = "Toppings",
            error = if (selected.isEmpty()) "Select at least one topping." else null,
        )
        CfButton(onClick = {}) { Text("Order") }
    }
}

val CheckboxGroupPage = Page(
    "CheckboxGroup",
    listOf(
        Example("Basic") { CheckboxGroupExample() },
        Example("Descriptions") { CheckboxGroupDescriptionsExample() },
        Example("Horizontal") { CheckboxGroupHorizontalExample() },
        Example("Columns") { CheckboxGroupColumnsExample() },
        Example("Disabled") { CheckboxGroupDisabledExample() },
        Example("Validation") { CheckboxGroupValidationExample() },
    ),
)
