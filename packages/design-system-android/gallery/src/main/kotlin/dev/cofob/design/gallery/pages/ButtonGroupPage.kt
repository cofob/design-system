package dev.cofob.design.gallery.pages

import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonGroup
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfDropdownMenu
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfMenuItem
import dev.cofob.design.CfOrientation
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page

@Composable
fun ButtonGroupExample() {
    CfButtonGroup(
        "Draft actions",
        { CfButton(onClick = {}) { Text("Publish") } },
        { CfButton(onClick = {}, variant = CfButtonVariant.Secondary) { Text("Save draft") } },
    )
}

@Composable
fun ButtonGroupAttachedExample() {
    CfButtonGroup(
        "History",
        { CfButton(onClick = {}, variant = CfButtonVariant.Secondary) { Text("Undo") } },
        { CfButton(onClick = {}, variant = CfButtonVariant.Secondary) { Text("Redo") } },
        attached = true,
    )
}

@Composable
fun ButtonGroupVerticalExample() {
    CfButtonGroup(
        "Zoom",
        { CfIconButton(onClick = {}, label = "Zoom in") { Icon(Icons.Plus, null) } },
        { CfIconButton(onClick = {}, label = "Zoom out") { Icon(Icons.Minus, null) } },
        attached = true,
        orientation = CfOrientation.Vertical,
    )
}

@Composable
fun ButtonGroupSelectionExample() {
    var view by remember { mutableStateOf("List") }
    val option = @Composable { name: String ->
        CfButton(
            onClick = { view = name },
            modifier = Modifier.semantics { selected = view == name },
            variant = if (view == name) CfButtonVariant.Primary else CfButtonVariant.Secondary,
        ) {
            Text(name)
        }
    }
    CfButtonGroup("View", { option("List") }, { option("Board") }, attached = true)
}

@Composable
fun ButtonGroupMenuExample() {
    var open by remember { mutableStateOf(false) }
    val actions = listOf(CfMenuItem("schedule", "Schedule"), CfMenuItem("discard", "Discard", destructive = true))
    CfButtonGroup(
        "Publish actions",
        { CfButton(onClick = {}, variant = CfButtonVariant.Secondary) { Text("Publish") } },
        {
            CfButton(onClick = { open = true }, variant = CfButtonVariant.Secondary) { Text("More") }
            CfDropdownMenu(open, { open = false }, actions, onSelect = {})
        },
        attached = true,
    )
}

val ButtonGroupPage = Page(
    "ButtonGroup",
    listOf(
        Example("Basic") { ButtonGroupExample() },
        Example("Attached") { ButtonGroupAttachedExample() },
        Example("Vertical") { ButtonGroupVerticalExample() },
        Example("Selection") { ButtonGroupSelectionExample() },
        Example("With a menu") { ButtonGroupMenuExample() },
    ),
    control = true,
)
