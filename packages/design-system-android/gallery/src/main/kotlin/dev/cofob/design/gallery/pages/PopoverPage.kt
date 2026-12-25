package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfLink
import dev.cofob.design.CfPlacement
import dev.cofob.design.CfPopover
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap

@Composable
fun PopoverExample() {
    var open by remember { mutableStateOf(false) }
    Box {
        CfButton(onClick = { open = true }) { Text("Storage details") }
        CfPopover(open, { open = false }) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("4.2 GB of 10 GB used.")
                CfLink("Manage storage", onClick = { open = false })
            }
        }
    }
}

@Composable
fun PopoverPlacementExample() {
    Wrap {
        CfPlacement.entries.forEach { placement ->
            var open by remember { mutableStateOf(false) }
            Box {
                CfButton(onClick = { open = true }) { Text(placement.name) }
                CfPopover(open, { open = false }, placement = placement) { Text("Placement: ${placement.name}") }
            }
        }
    }
}

@Composable
fun PopoverTriggerExample() {
    var open by remember { mutableStateOf(false) }
    Box {
        CfIconButton(onClick = { open = true }, label = "About drafts") { Icon(Icons.Info, contentDescription = null) }
        CfPopover(open, { open = false }) { Text("Only you can see drafts.") }
    }
}

@Composable
fun PopoverStateExample() {
    var open by remember { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(if (open) "Open" else "Closed")
        Box {
            CfButton(onClick = { open = true }) { Text("Share") }
            CfPopover(open, { open = false }) { CfButton(onClick = { open = false }) { Text("Copy link") } }
        }
    }
}

val PopoverPage = Page(
    "Popover",
    listOf(
        Example("Basic") { PopoverExample() },
        Example("Placement") { PopoverPlacementExample() },
        Example("Custom trigger") { PopoverTriggerExample() },
        Example("State") { PopoverStateExample() },
    ),
)
