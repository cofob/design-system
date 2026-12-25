package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfHeading
import dev.cofob.design.CfSize
import dev.cofob.design.CfTextField
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Sample

@Composable
fun InlineExample() {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
        CfButton(onClick = {}) { Text("Save") }
        CfButton(onClick = {}, variant = CfButtonVariant.Secondary) { Text("Cancel") }
    }
}

@Composable
fun InlineToolbarExample() {
    FlowRow(
        Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        Text("3 files selected")
        Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
            CfButton(onClick = {}, variant = CfButtonVariant.Secondary) { Text("Move") }
            CfButton(onClick = {}) { Text("Download") }
        }
    }
}

@Composable
fun InlineAlignExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space4)) {
        CfHeading("Version 2.1", Modifier.alignByBaseline(), level = 3)
        Text("20 July 2026", Modifier.alignByBaseline(), color = CofobTheme.colors.textMuted)
    }
}

@Composable
fun InlineStretchExample() {
    Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space1)) {
        Sample("Draft", Modifier.fillMaxHeight())
        Sample("Published\n20 July 2026", Modifier.fillMaxHeight())
    }
}

@Composable
fun InlineNoWrapExample() {
    Row(
        horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text("Send a weekly summary of the changes to all project members", Modifier.weight(1f))
        CfButton(onClick = {}, variant = CfButtonVariant.Secondary, size = CfSize.Sm) { Text("Edit") }
    }
}

@Composable
fun InlineFieldExample() {
    Row(
        horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2),
        verticalAlignment = Alignment.Bottom,
    ) {
        CfTextField(rememberTextFieldState(), Modifier.weight(1f), label = "New step")
        CfButton(onClick = {}, variant = CfButtonVariant.Secondary) { Text("Add") }
    }
}

val InlinePage = Page(
    "Inline",
    listOf(
        Example("Basic") { InlineExample() },
        Example("Toolbar") { InlineToolbarExample() },
        Example("Alignment") { InlineAlignExample() },
        Example("Equal height") { InlineStretchExample() },
        Example("No wrap") { InlineNoWrapExample() },
        Example("Field and button") { InlineFieldExample() },
    ),
)
