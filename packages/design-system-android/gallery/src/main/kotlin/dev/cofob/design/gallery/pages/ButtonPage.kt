package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfSize
import dev.cofob.design.CfTextField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun ButtonExample() {
    CfButton(onClick = {}) { Text("Save changes") }
}

@Composable
fun ButtonVariantsExample() {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        CfButton(onClick = {}) { Text("Publish") }
        CfButton(onClick = {}, variant = CfButtonVariant.Secondary) { Text("Preview") }
        CfButton(onClick = {}, variant = CfButtonVariant.Ghost) { Text("Cancel") }
        CfButton(onClick = {}, variant = CfButtonVariant.Danger) { Text("Delete") }
    }
}

@Composable
fun ButtonSizesExample() {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        CfButton(onClick = {}, size = CfSize.Sm) { Text("Small") }
        CfButton(onClick = {}, size = CfSize.Md) { Text("Medium") }
        CfButton(onClick = {}, size = CfSize.Lg) { Text("Large") }
    }
}

@Composable
fun ButtonIconsExample() {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        CfButton(onClick = {}, leading = { Icon(Icons.Save, contentDescription = null) }) { Text("Save") }
        CfButton(
            onClick = {},
            variant = CfButtonVariant.Secondary,
            trailing = { Icon(Icons.ArrowRight, contentDescription = null) },
        ) {
            Text("Next")
        }
        CfButton(
            onClick = {},
            variant = CfButtonVariant.Secondary,
            leading = { Text("★") },
            trailing = { Text("12") },
        ) {
            Text("Star")
        }
    }
}

@Composable
fun ButtonDisabledExample() {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        CfButton(onClick = {}, enabled = false) { Text("Publish") }
        CfButton(onClick = {}, enabled = false, variant = CfButtonVariant.Secondary) { Text("Archive") }
    }
}

@Composable
fun ButtonLoadingExample(initial: Boolean = false) {
    var loading by remember { mutableStateOf(initial) }
    val scope = rememberCoroutineScope()

    CfButton(
        loading = loading,
        onClick = {
            scope.launch {
                loading = true
                delay(2000)
                loading = false
            }
        },
    ) {
        Text("Publish")
    }
}

@Composable
fun ButtonFormExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfTextField(rememberTextFieldState(), label = "Email", required = true)
        CfButton(onClick = {}, modifier = Modifier.fillMaxWidth()) { Text("Subscribe") }
    }
}

val ButtonPage = Page(
    "Button",
    listOf(
        Example("Basic") { ButtonExample() },
        Example("Variants") { ButtonVariantsExample() },
        Example("Sizes") { ButtonSizesExample() },
        Example("Icons") { ButtonIconsExample() },
        Example("Disabled") { ButtonDisabledExample() },
        Example("Loading") { ButtonLoadingExample(initial = true) },
        Example("In a form") { ButtonFormExample() },
    ),
    control = true,
)
