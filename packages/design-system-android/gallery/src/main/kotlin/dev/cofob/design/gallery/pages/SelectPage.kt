package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfOption
import dev.cofob.design.CfSelect
import dev.cofob.design.CfSize
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.label

private val regions =
    listOf(CfOption("eu", "Europe"), CfOption("us", "North America"), CfOption("ap", "Asia Pacific"))

@Composable
fun SelectExample() {
    var region by remember { mutableStateOf("eu") }
    CfSelect(regions, region, { region = it }, label = "Region")
}

private val roles = listOf(CfOption("editor", "Editor"), CfOption("viewer", "Viewer"))

@Composable
fun SelectPlaceholderExample() {
    var role by remember { mutableStateOf<String?>(null) }
    CfSelect(
        roles,
        role,
        { role = it },
        label = "Role",
        required = true,
        placeholder = "Choose a role",
        hint = "You can change it later.",
    )
}

private val fonts = listOf(
    CfOption("manrope", "Manrope", group = "Sans serif"),
    CfOption("inter", "Inter", group = "Sans serif"),
    CfOption("plex-mono", "IBM Plex Mono", group = "Monospace"),
)

@Composable
fun SelectGroupsExample() {
    var font by remember { mutableStateOf("manrope") }
    CfSelect(fonts, font, { font = it }, label = "Font")
}

private val plans = listOf(CfOption("free", "Free"), CfOption("team", "Team"))

@Composable
fun SelectErrorExample() {
    var plan by remember { mutableStateOf("free") }
    CfSelect(plans, plan, { plan = it }, label = "Plan", error = "This plan does not include private notes.")
}

private val rows = listOf(CfOption(10, "10 rows"), CfOption(50, "50 rows"))

@Composable
fun SelectSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfSize.entries.forEach { size ->
            var count by remember { mutableIntStateOf(10) }
            CfSelect(rows, count, { count = it }, label = size.label, size = size)
        }
    }
}

@Composable
fun SelectDisabledExample() {
    CfSelect(regions, "eu", {}, label = "Data region", enabled = false)
}

val SelectPage = Page(
    "Select",
    listOf(
        Example("Basic") { SelectExample() },
        Example("Placeholder and hint") { SelectPlaceholderExample() },
        Example("Groups") { SelectGroupsExample() },
        Example("With an error") { SelectErrorExample() },
        Example("Sizes") { SelectSizesExample() },
        Example("Disabled") { SelectDisabledExample() },
    ),
    control = true,
)
