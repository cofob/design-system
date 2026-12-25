package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.cofob.design.CfOption
import dev.cofob.design.CfOrientation
import dev.cofob.design.CfRadioGroup
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

private val plans = listOf(CfOption("starter", "Starter"), CfOption("pro", "Pro"))

@Composable
fun RadioGroupExample() {
    var plan by remember { mutableStateOf("pro") }
    CfRadioGroup(plans, plan, { plan = it }, label = "Plan")
}

private val visibility = listOf(
    CfOption("public", "Public", description = "Anyone can read it."),
    CfOption("team", "Team", description = "Only members can read it."),
    CfOption("private", "Private", enabled = false),
)

@Composable
fun RadioGroupDescriptionsExample() {
    var selected by remember { mutableStateOf("team") }
    CfRadioGroup(
        visibility,
        selected,
        { selected = it },
        label = "Visibility",
        description = "You can change this later.",
    )
}

private val units = listOf(CfOption("metric", "Metric"), CfOption("imperial", "Imperial"))

@Composable
fun RadioGroupHorizontalExample() {
    var unit by remember { mutableStateOf("metric") }
    CfRadioGroup(units, unit, { unit = it }, label = "Units", orientation = CfOrientation.Horizontal)
}

private val contacts = listOf(CfOption("email", "Email"), CfOption("phone", "Phone"))

@Composable
fun RadioGroupErrorExample() {
    var contact by remember { mutableStateOf<String?>(null) }
    CfRadioGroup(
        contacts,
        contact,
        { contact = it },
        label = "Contact method",
        error = if (contact == null) "Choose a contact method." else null,
    )
}

private val channels = listOf(CfOption("stable", "Stable"), CfOption("beta", "Beta"))

@Composable
fun RadioGroupDisabledExample() {
    CfRadioGroup(channels, "stable", {}, label = "Release channel", enabled = false)
}

val RadioGroupPage = Page(
    "RadioGroup",
    listOf(
        Example("Basic") { RadioGroupExample() },
        Example("Descriptions") { RadioGroupDescriptionsExample() },
        Example("Horizontal") { RadioGroupHorizontalExample() },
        Example("With an error") { RadioGroupErrorExample() },
        Example("Disabled") { RadioGroupDisabledExample() },
    ),
)
