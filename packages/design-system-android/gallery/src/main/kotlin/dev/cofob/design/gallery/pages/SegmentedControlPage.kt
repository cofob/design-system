package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfForm
import dev.cofob.design.CfOption
import dev.cofob.design.CfSegmentedControl
import dev.cofob.design.CfSize
import dev.cofob.design.CfTextField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.label

private val views = listOf(CfOption("list", "List"), CfOption("board", "Board"), CfOption("calendar", "Calendar"))

@Composable
fun SegmentedControlExample() {
    var view by remember { mutableStateOf("list") }
    CfSegmentedControl(views, view, { view = it }, label = "View")
}

private val periods = listOf(CfOption("day", "Day"), CfOption("week", "Week"))

@Composable
fun SegmentedControlSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfSize.entries.forEach { size ->
            var period by remember { mutableStateOf("day") }
            CfSegmentedControl(periods, period, { period = it }, label = size.label, size = size)
        }
    }
}

private val plans = listOf(CfOption("free", "Free"), CfOption("team", "Team"))
private val regions =
    listOf(CfOption("eu", "Europe"), CfOption("us", "America"), CfOption("ap", "Asia", enabled = false))

@Composable
fun SegmentedControlDisabledExample() {
    var region by remember { mutableStateOf("eu") }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfSegmentedControl(plans, "team", {}, label = "Plan", enabled = false)
        CfSegmentedControl(regions, region, { region = it }, label = "Region")
    }
}

private val filters = listOf(CfOption("all", "All"), CfOption("open", "Open"), CfOption("done", "Done"))
private val tasks = listOf("Update the menu" to "open", "Order chairs" to "done")

@Composable
fun SegmentedControlFilterExample() {
    var filter by remember { mutableStateOf("all") }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfSegmentedControl(filters, filter, { filter = it }, label = "Task status", labelHidden = true)
        Column {
            tasks.filter { filter == "all" || it.second == filter }.forEach { Text(it.first) }
        }
    }
}

private val cycles = listOf(CfOption("month", "Monthly"), CfOption("year", "Yearly"))

@Composable
fun SegmentedControlFullWidthExample() {
    var cycle by remember { mutableStateOf("year") }
    CfSegmentedControl(cycles, cycle, { cycle = it }, label = "Billing", fullWidth = true)
}

@Composable
fun SegmentedControlFormExample() {
    var cycle by remember { mutableStateOf("year") }
    CfForm {
        CfTextField(rememberTextFieldState(), label = "Team name")
        CfSegmentedControl(cycles, cycle, { cycle = it }, label = "Billing", fullWidth = true)
        CfButton(onClick = {}) { Text("Continue") }
    }
}

val SegmentedControlPage = Page(
    "SegmentedControl",
    listOf(
        Example("Basic") { SegmentedControlExample() },
        Example("Sizes") { SegmentedControlSizesExample() },
        Example("Disabled") { SegmentedControlDisabledExample() },
        Example("Filter with a hidden label") { SegmentedControlFilterExample() },
        Example("Full width") { SegmentedControlFullWidthExample() },
        Example("In a form") { SegmentedControlFormExample() },
    ),
    control = true,
)
