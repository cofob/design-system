package dev.cofob.design.gallery.pages

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfDescription
import dev.cofob.design.CfDescriptionList
import dev.cofob.design.CfKbd
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap

@Composable
fun KbdExample() {
    Wrap {
        Text("Press")
        CfKbd("Esc")
        Text("to close.")
    }
}

@Composable
fun KbdCombinationExample() {
    CfKbd("Ctrl", "Shift", "P")
}

@Composable
fun KbdSequenceExample() {
    CfKbd("G", "N", separator = "then")
}

@Composable
fun KbdLabelExample() {
    Wrap {
        CfKbd("⇪", label = "Caps Lock")
        CfKbd("⌘", ".", label = "Command and period")
    }
}

private val shortcuts = listOf(
    CfDescription("Search") { CfKbd("Ctrl", "K") },
    CfDescription("Save") { CfKbd("Ctrl", "S") },
)

@Composable
fun KbdListExample() {
    CfDescriptionList(shortcuts, sideBySide = true, termWidth = 96.dp)
}

val KbdPage = Page(
    "Kbd",
    listOf(
        Example("Basic") { KbdExample() },
        Example("Key combination") { KbdCombinationExample() },
        Example("Key sequence") { KbdSequenceExample() },
        Example("Spoken label") { KbdLabelExample() },
        Example("Shortcut list") { KbdListExample() },
    ),
)
