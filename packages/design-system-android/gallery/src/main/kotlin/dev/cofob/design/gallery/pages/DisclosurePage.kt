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
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfDisclosure
import dev.cofob.design.CfForm
import dev.cofob.design.CfTextField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun DisclosureExample() {
    CfDisclosure("System requirements") { Text("Android 11 and 2 GB of memory.") }
}

@Composable
fun DisclosureInitiallyOpenExample() {
    CfDisclosure("Changes in this version", initiallyOpen = true) { Text("Faster search and fewer requests.") }
}

@Composable
fun DisclosureNoAnimationExample() {
    CfDisclosure("System requirements", animate = false) { Text("Android 11 and 2 GB of memory.") }
}

@Composable
fun DisclosureStateExample() {
    var open by remember { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfButton(onClick = { open = !open }, variant = CfButtonVariant.Secondary) {
            Text(if (open) "Hide log" else "Show log")
        }
        CfDisclosure(open, { open = it }, "Build log") { Text("Built 42 pages in 3 seconds.") }
    }
}

@Composable
fun DisclosureFormExample() {
    CfForm {
        CfTextField(rememberTextFieldState("main"), label = "Branch")
        CfDisclosure("Advanced settings") {
            CfTextField(rememberTextFieldState("npm run build"), label = "Build command")
        }
        CfButton(onClick = {}) { Text("Deploy") }
    }
}

val DisclosurePage = Page(
    "Disclosure",
    listOf(
        Example("Basic") { DisclosureExample() },
        Example("Open at first") { DisclosureInitiallyOpenExample() },
        Example("Without animation") { DisclosureNoAnimationExample() },
        Example("State") { DisclosureStateExample() },
        Example("In a form") { DisclosureFormExample() },
    ),
)
