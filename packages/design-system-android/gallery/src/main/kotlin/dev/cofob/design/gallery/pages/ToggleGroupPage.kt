package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfOption
import dev.cofob.design.CfSize
import dev.cofob.design.CfToggleGroup
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.label

private val periods =
    listOf(CfOption("day", "Today"), CfOption("week", "This week"), CfOption("month", "This month"))

@Composable
fun ToggleGroupExample() {
    var period by remember { mutableStateOf(setOf("week")) }
    CfToggleGroup(periods, period, { period = it }, label = "Period")
}

private fun option(value: String, icon: ImageVector) =
    CfOption(value, value, icon = { Icon(icon, contentDescription = null) })

private val formats =
    listOf(option("Bold", Icons.Bold), option("Italic", Icons.Italic), option("Underline", Icons.Underline))

@Composable
fun ToggleGroupToolbarExample() {
    var format by remember { mutableStateOf(setOf("Bold")) }
    CfToggleGroup(formats, format, { format = it }, label = "Text format", multiple = true, iconOnly = true)
}

private val tools = listOf(option("Move", Icons.Move), option("Rotate", Icons.RotateCw))

@Composable
fun ToggleGroupTooltipExample() {
    var tool by remember { mutableStateOf(setOf("Move")) }
    CfToggleGroup(tools, tool, { tool = it }, label = "Tool", iconOnly = true, tooltip = true)
}

private val tags = listOf(CfOption("bug", "Bugs"), CfOption("feature", "Features"), CfOption("docs", "Docs"))
private val issues = listOf("Login fails" to "bug", "Dark theme" to "feature", "Install guide" to "docs")

@Composable
fun ToggleGroupFilterExample() {
    var selected by remember { mutableStateOf(setOf("bug", "docs")) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfToggleGroup(tags, selected, { selected = it }, label = "Tags", multiple = true)
        Text(issues.filter { selected.isEmpty() || it.second in selected }.joinToString { it.first })
    }
}

private val columns = listOf(CfOption("size", "Size"), CfOption("date", "Date"))

@Composable
fun ToggleGroupSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfSize.entries.forEach { size ->
            var column by remember { mutableStateOf(setOf("size")) }
            CfToggleGroup(columns, column, { column = it }, label = "${size.label} columns", size = size)
        }
    }
}

private val channels =
    listOf(CfOption("email", "Email"), CfOption("sms", "SMS", enabled = false), CfOption("push", "Push"))

@Composable
fun ToggleGroupDisabledExample() {
    var channel by remember { mutableStateOf(setOf("email")) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfToggleGroup(channels, channel, { channel = it }, label = "Channels")
        CfToggleGroup(channels, setOf("email"), {}, label = "Locked channels", enabled = false)
    }
}

val ToggleGroupPage = Page(
    "ToggleGroup",
    listOf(
        Example("Basic") { ToggleGroupExample() },
        Example("Icon toolbar") { ToggleGroupToolbarExample() },
        Example("Tooltips") { ToggleGroupTooltipExample() },
        Example("Filter") { ToggleGroupFilterExample() },
        Example("Sizes") { ToggleGroupSizesExample() },
        Example("Disabled") { ToggleGroupDisabledExample() },
    ),
    control = true,
)
