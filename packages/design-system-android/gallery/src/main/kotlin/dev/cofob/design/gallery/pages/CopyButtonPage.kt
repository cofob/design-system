package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfCode
import dev.cofob.design.CfCopyButton
import dev.cofob.design.CfCopyState
import dev.cofob.design.CfSize
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import kotlin.time.Duration.Companion.seconds

@Composable
fun CopyButtonExample() {
    CfCopyButton("npm install")
}

@Composable
fun CopyButtonVariantsExample() {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        CfButtonVariant.entries.forEach { CfCopyButton(it.name, variant = it, copyLabel = it.name) }
    }
}

@Composable
fun CopyButtonSizesExample() {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        CfCopyButton("small", copyLabel = "Small", size = CfSize.Sm)
        CfCopyButton("medium", copyLabel = "Medium", size = CfSize.Md)
        CfCopyButton("large", copyLabel = "Large", size = CfSize.Lg)
    }
}

@Composable
fun CopyButtonIconOnlyExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        CfCode("8f3c2ab")
        CfCopyButton(
            "8f3c2ab",
            copyLabel = "Copy commit",
            iconOnly = true,
            size = CfSize.Sm,
            variant = CfButtonVariant.Ghost,
        )
    }
}

@Composable
fun CopyButtonLabelsExample() {
    CfCopyButton(
        "hello@example.com",
        copyLabel = "Copy email",
        copiedLabel = "Email copied",
        copyErrorLabel = "Not copied",
        copiedMessage = "Email address copied.",
        copyErrorMessage = "Copy the address by hand.",
    )
}

@Composable
fun CopyButtonStateExample() {
    var state by remember { mutableStateOf(CfCopyState.Idle) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfCopyButton("K7QM-42PX", copyResetAfter = 5.seconds, onCopyStateChange = { state = it })
        Text("State: $state")
    }
}

val CopyButtonPage = Page(
    "CopyButton",
    listOf(
        Example("Basic") { CopyButtonExample() },
        Example("Variants") { CopyButtonVariantsExample() },
        Example("Sizes") { CopyButtonSizesExample() },
        Example("Icon only") { CopyButtonIconOnlyExample() },
        Example("Labels and messages") { CopyButtonLabelsExample() },
        Example("State and reset time") { CopyButtonStateExample() },
    ),
    control = true,
)
