package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfDialog
import dev.cofob.design.CfDropdownMenu
import dev.cofob.design.CfMenuItem
import dev.cofob.design.CfSize
import dev.cofob.design.CfTextField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import dev.cofob.design.gallery.label

@Composable
fun DialogExample() {
    var open by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }) { Text("About this app") }
    if (open) {
        CfDialog({ open = false }, title = "About this app") { Text("Version 2.4, released on 14 July.") }
    }
}

@Composable
fun DialogConfirmExample() {
    var open by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }) { Text("Delete project") }
    if (open) {
        CfDialog(
            { open = false },
            title = "Delete this project?",
            description = "You cannot undo this action.",
            footer = {
                CfButton(onClick = { open = false }, variant = CfButtonVariant.Secondary) { Text("Cancel") }
                CfButton(onClick = { open = false }, variant = CfButtonVariant.Danger) { Text("Delete") }
            },
        ) { Text("All drafts and images in the project are removed.") }
    }
}

@Composable
fun DialogFormExample() {
    var open by remember { mutableStateOf(false) }
    val name = rememberTextFieldState("Field notes")
    var saved by remember { mutableStateOf("Field notes") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Name: $saved")
        CfButton(onClick = { open = true }) { Text("Rename") }
    }
    if (open) {
        val save = {
            saved = name.text.toString()
            open = false
        }
        CfDialog({ open = false }, title = "Rename project", footer = { CfButton(save) { Text("Save") } }) {
            CfTextField(name, label = "Name", onKeyboardAction = { save() })
        }
    }
}

@Composable
fun DialogSizesExample() {
    var size by remember { mutableStateOf<CfSize?>(null) }
    Wrap {
        CfSize.entries.forEach { CfButton(onClick = { size = it }) { Text(it.label) } }
    }
    size?.let {
        CfDialog({ size = null }, title = it.label, size = it) { Text("Version 2.4, released on 14 July.") }
    }
}

@Composable
fun DialogLongContentExample() {
    var open by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }) { Text("Releases") }
    if (open) {
        CfDialog(
            { open = false },
            title = "Releases",
            fullScreenOnPhone = true,
            footer = { CfButton(onClick = { open = false }) { Text("Done") } },
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                for (release in 24 downTo 1) Text("Version 2.$release")
            }
        }
    }
}

@Composable
fun DialogMenuExample() {
    val actions = listOf(CfMenuItem("copy", "Copy link"), CfMenuItem("details", "Show details"))
    var menu by remember { mutableStateOf(false) }
    var details by remember { mutableStateOf(false) }
    Box {
        CfButton(onClick = { menu = true }) { Text("File actions") }
        CfDropdownMenu(menu, { menu = false }, actions, { details = it.id == "details" })
    }
    if (details) {
        CfDialog({ details = false }, title = "File details") { Text("report.pdf, 1.2 MB") }
    }
}

@Composable
fun DialogLabelsExample() {
    var open by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }, Modifier.semantics { contentDescription = "Open 3 comments" }) { Text("3") }
    if (open) {
        CfDialog({ open = false }, title = "Comments", closeLabel = "Close comments") { Text("Three comments are open.") }
    }
}

val DialogPage = Page(
    "Dialog",
    listOf(
        Example("Basic") { DialogExample() },
        Example("With a footer") { DialogConfirmExample() },
        Example("With a form") { DialogFormExample() },
        Example("Sizes") { DialogSizesExample() },
        Example("Long content, full screen on phones") { DialogLongContentExample() },
        Example("Opened from a menu") { DialogMenuExample() },
        Example("Button labels") { DialogLabelsExample() },
    ),
)
