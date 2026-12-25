package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfFieldset
import dev.cofob.design.CfRadio
import dev.cofob.design.CfSize
import dev.cofob.design.CfTypography
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.label

@Composable
fun RadioExample() {
    var format by remember { mutableStateOf("csv") }
    CfFieldset("Export format") {
        Column(Modifier.selectableGroup()) {
            CfRadio(format == "csv", { format = "csv" }, label = "CSV")
            CfRadio(format == "json", { format = "json" }, label = "JSON", description = "Keeps nested data.")
        }
    }
}

@Composable
fun RadioStateExample() {
    var view by remember { mutableStateOf("day") }
    Row(
        Modifier.selectableGroup(),
        horizontalArrangement = Arrangement.spacedBy(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CfRadio(view == "day", { view = "day" }, label = "Day")
        CfRadio(view == "week", { view = "week" }, label = "Week")
        Text("View: $view", color = CofobTheme.colors.textMuted)
    }
}

@Composable
fun RadioLabelExample() {
    var billing by remember { mutableStateOf("monthly") }
    Column(Modifier.selectableGroup()) {
        CfRadio(billing == "monthly", { billing = "monthly" }, label = "Monthly")
        CfRadio(billing == "yearly", { billing = "yearly" }) {
            Text("Yearly ")
            Text("Save 20%", color = CofobTheme.colors.success, style = CfTypography.textSm)
        }
    }
}

@Composable
fun RadioSizesExample() {
    var selected by remember { mutableStateOf(CfSize.Md) }
    FlowRow(Modifier.selectableGroup(), horizontalArrangement = Arrangement.spacedBy(24.dp)) {
        CfSize.entries.forEach { CfRadio(it == selected, { selected = it }, label = it.label, size = it) }
    }
}

val RadioPage = Page(
    "Radio",
    listOf(
        Example("Basic") { RadioExample() },
        Example("State") { RadioStateExample() },
        Example("Other content in the label") { RadioLabelExample() },
        Example("Sizes") { RadioSizesExample() },
    ),
    control = true,
)
