package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfSize
import dev.cofob.design.CfSwitch
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.label
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun SwitchExample() {
    var notifications by remember { mutableStateOf(false) }

    CfSwitch(notifications, { notifications = it }, label = "Build notifications")
}

@Composable
fun SwitchDescriptionExample() {
    var backup by remember { mutableStateOf(true) }

    CfSwitch(backup, { backup = it }, label = "Daily backup", description = "Runs at 03:00.")
}

@Composable
fun SwitchErrorExample() {
    var backup by remember { mutableStateOf(false) }

    CfSwitch(
        backup,
        { backup = it },
        label = "Daily backup",
        error = "The backup did not start. Connect a disk.",
    )
}

@Composable
fun SwitchControlledExample() {
    var online by remember { mutableStateOf(true) }

    Column {
        CfSwitch(online, { online = it }, label = "Show online status")
        Text(if (online) "Visible to your team" else "Hidden")
    }
}

@Composable
fun SwitchSavingExample() {
    var published by remember { mutableStateOf(false) }
    var saving by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    CfSwitch(
        checked = published,
        onCheckedChange = {
            scope.launch {
                saving = true
                delay(1000)
                published = it
                saving = false
            }
        },
        label = if (saving) "Saving" else "Published",
        enabled = !saving,
    )
}

@Composable
fun SwitchDisabledExample() {
    CfSwitch(checked = true, onCheckedChange = {}, label = "Daily backup", enabled = false)
}

@Composable
fun SwitchSizesExample() {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(24.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        CfSize.entries.forEach { size ->
            var checked by remember { mutableStateOf(false) }
            CfSwitch(checked, { checked = it }, label = size.label, size = size)
        }
    }
}

val SwitchPage = Page(
    "Switch",
    listOf(
        Example("Basic") { SwitchExample() },
        Example("Description and default value") { SwitchDescriptionExample() },
        Example("With an error") { SwitchErrorExample() },
        Example("Controlled") { SwitchControlledExample() },
        Example("Save on change") { SwitchSavingExample() },
        Example("Disabled") { SwitchDisabledExample() },
        Example("Sizes") { SwitchSizesExample() },
    ),
    control = true,
)
