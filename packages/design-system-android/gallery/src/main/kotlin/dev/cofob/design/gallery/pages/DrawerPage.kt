package dev.cofob.design.gallery.pages

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import dev.cofob.design.CfButton
import dev.cofob.design.CfCheckbox
import dev.cofob.design.CfDrawer
import dev.cofob.design.CfDrawerSide
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap

@Composable
fun DrawerExample() {
    var open by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }) { Text("Show history") }
    if (open) {
        CfDrawer({ open = false }, title = "History") { Text("Mira changed the title at 09:41.") }
    }
}

@Composable
fun DrawerFooterExample() {
    var open by remember { mutableStateOf(false) }
    var drafts by remember { mutableStateOf(false) }
    var archived by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }) { Text("Open filters") }
    if (open) {
        CfDrawer(
            { open = false },
            title = "Filters",
            description = "Choose which notes to show.",
            footer = { CfButton(onClick = { open = false }) { Text("Show results") } },
        ) {
            CfCheckbox(drafts, { drafts = it }, "Drafts")
            CfCheckbox(archived, { archived = it }, "Archived notes")
        }
    }
}

@Composable
fun DrawerSidesExample() {
    var side by remember { mutableStateOf<CfDrawerSide?>(null) }
    Wrap {
        CfDrawerSide.entries.forEach { CfButton(onClick = { side = it }) { Text(it.name) } }
    }
    side?.let {
        CfDrawer({ side = null }, title = "Drawer", side = it) { Text("Opens from the side “${it.name}”.") }
    }
}

@Composable
fun DrawerLabelsExample() {
    var open by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }, Modifier.semantics { contentDescription = "Open 5 messages" }) { Text("5") }
    if (open) {
        CfDrawer({ open = false }, title = "Messages", closeLabel = "Close messages") { Text("Five messages are new.") }
    }
}

val DrawerPage = Page(
    "Drawer",
    listOf(
        Example("Basic") { DrawerExample() },
        Example("With a footer") { DrawerFooterExample() },
        Example("Sides") { DrawerSidesExample() },
        Example("Button labels") { DrawerLabelsExample() },
    ),
)
