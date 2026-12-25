package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfActionBar
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfForm
import dev.cofob.design.CfTextField
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun ActionBarExample() {
    var saved by remember { mutableStateOf("Kitchen") }
    val name = rememberTextFieldState(saved)
    val place = rememberTextFieldState("Ground floor")
    val owner = rememberTextFieldState("Ada")
    val changed = name.text.toString() != saved
    Column(Modifier.height(256.dp)) {
        CfForm(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            CfTextField(name, label = "Name")
            CfTextField(place, label = "Place")
            CfTextField(owner, label = "Owner")
        }
        CfActionBar(
            actions = {
                val discard = { name.setTextAndPlaceCursorAtEnd(saved) }
                CfButton(discard, enabled = changed, variant = CfButtonVariant.Secondary) { Text("Discard") }
                CfButton({ saved = name.text.toString() }, enabled = changed) { Text("Save") }
            },
        ) {
            Text(
                if (changed) "Not saved" else "No changes",
                Modifier.semantics { liveRegion = LiveRegionMode.Polite },
                CofobTheme.colors.textMuted,
                style = MaterialTheme.typography.bodyMedium,
            )
        }
    }
}

@Composable
fun ActionBarButtonsExample() {
    CfActionBar(actions = { CfButton(onClick = {}) { Text("Next step") } })
}

val ActionBarPage = Page(
    "ActionBar",
    listOf(
        Example("Basic") { ActionBarExample() },
        Example("Only buttons") { ActionBarButtonsExample() },
    ),
)
