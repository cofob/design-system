package dev.cofob.design.gallery.pages

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.error
import dev.cofob.design.CfButton
import dev.cofob.design.CfCombobox
import dev.cofob.design.CfForm
import dev.cofob.design.CfOption
import dev.cofob.design.cfComboboxLabels
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import kotlinx.coroutines.delay

private val frameworks = listOf(CfOption("astro", "Astro"), CfOption("react", "React"), CfOption("svelte", "Svelte"))

@Composable
fun ComboboxExample() {
    var framework by remember { mutableStateOf<String?>(null) }
    CfCombobox(frameworks, framework, { framework = it }, label = "Framework", placeholder = "Search frameworks")
}

private val channels = listOf(
    CfOption("email", "Email"),
    CfOption("push", "Push"),
    CfOption("slack", "Slack"),
    CfOption("sms", "SMS"),
)

@Composable
fun ComboboxMultipleExample() {
    var selected by remember { mutableStateOf(setOf("email", "push")) }
    CfCombobox(channels, selected, { selected = it }, label = "Channels")
}

private val offices = listOf(
    CfOption("tallinn", "Tallinn", group = "Europe"),
    CfOption("berlin", "Berlin", group = "Europe"),
    CfOption("tokyo", "Tokyo", group = "Asia"),
    CfOption("seoul", "Seoul", group = "Asia"),
)

@Composable
fun ComboboxGroupsExample() {
    var office by remember { mutableStateOf<String?>(null) }
    CfCombobox(offices, office, { office = it }, label = "Office")
}

private suspend fun findCities(query: String): List<CfOption<String>> {
    delay(500)
    return listOf("Tallinn", "Tampere", "Tartu", "Turku")
        .filter { it.contains(query, ignoreCase = true) }
        .map { CfOption(it, it) }
}

@Composable
fun ComboboxSearchExample() {
    var city by remember { mutableStateOf<String?>(null) }
    CfCombobox(
        emptyList(),
        city,
        { city = it },
        label = "City",
        placeholder = "Type the name of a city",
        loadOptions = ::findCities,
    )
}

@Composable
fun ComboboxSearchErrorExample() {
    var person by remember { mutableStateOf<String?>(null) }
    CfCombobox(
        emptyList(),
        person,
        { person = it },
        label = "Person",
        loadOptions = {
            delay(500)
            error("Offline")
        },
        labels = cfComboboxLabels(loading = "Searching", loadError = "Search is offline. Try again later."),
    )
}

private val licenses = listOf(
    CfOption("mit", "MIT", description = "Short and permissive"),
    CfOption("apache", "Apache 2.0", description = "Permissive with a patent grant"),
    CfOption("gpl", "GPL 3.0", description = "Not available for this project", enabled = false),
)

@Composable
fun ComboboxDescriptionsExample() {
    var license by remember { mutableStateOf<String?>("mit") }
    CfCombobox(licenses, license, { license = it }, label = "License", clearable = true)
}

@Composable
fun ComboboxDisabledExample() {
    CfCombobox(frameworks, "react", {}, label = "Library", hint = "Set by the project.", enabled = false)
}

@Composable
fun ComboboxFormExample() {
    val countries = listOf(CfOption("ee", "Estonia"), CfOption("fi", "Finland"), CfOption("lv", "Latvia"))
    var country by remember { mutableStateOf<String?>(null) }
    CfForm {
        CfCombobox(countries, country, { country = it }, label = "Country", hint = "Used for the invoice.", required = true)
        CfButton(onClick = {}) { Text("Continue") }
    }
}

val ComboboxPage = Page(
    "Combobox",
    listOf(
        Example("Basic") { ComboboxExample() },
        Example("Several values") { ComboboxMultipleExample() },
        Example("Groups") { ComboboxGroupsExample() },
        Example("Server search") { ComboboxSearchExample() },
        Example("Failed search") { ComboboxSearchErrorExample() },
        Example("Descriptions and clear button") { ComboboxDescriptionsExample() },
        Example("Disabled") { ComboboxDisabledExample() },
        Example("In a form") { ComboboxFormExample() },
    ),
    control = true,
)
