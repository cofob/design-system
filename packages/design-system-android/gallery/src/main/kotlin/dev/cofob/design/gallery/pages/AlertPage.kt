package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAlert
import dev.cofob.design.CfAlertVariant
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfSize
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page

@Composable
fun AlertExample() {
    CfAlert(title = "Maintenance on Sunday") { Text("The editor is read-only from 02:00 to 04:00.") }
}

@Composable
fun AlertTonesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfAlert(tone = CfTone.Neutral) { Text("The archive has 12 notes.") }
        CfAlert(tone = CfTone.Info) { Text("A new version is available.") }
        CfAlert(tone = CfTone.Success) { Text("Changes saved.") }
        CfAlert(tone = CfTone.Warning) { Text("The certificate expires in 7 days.") }
        CfAlert(tone = CfTone.Danger) { Text("The upload failed.") }
    }
}

@Composable
fun AlertIconExample() {
    CfAlert(
        title = "Storage is almost full",
        tone = CfTone.Warning,
        icon = { Icon(Icons.TriangleAlert, contentDescription = null) },
    ) { Text("9.6 GB of 10 GB used.") }
}

@Composable
fun AlertDismissibleExample() {
    var open by remember { mutableStateOf(true) }
    if (open) {
        CfAlert(
            title = "Changes saved",
            tone = CfTone.Success,
            dismissLabel = "Dismiss saved message",
            onDismiss = { open = false },
        ) { Text("The new version is live.") }
    } else {
        CfButton(onClick = { open = true }) { Text("Show alert") }
    }
}

@Composable
fun AlertBannerExample() {
    var open by remember { mutableStateOf(true) }
    if (open) {
        CfAlert(
            tone = CfTone.Warning,
            variant = CfAlertVariant.Banner,
            dismissLabel = "Dismiss banner",
            onDismiss = { open = false },
        ) { Text("The editor is read-only on Sunday from 02:00 to 04:00.") }
    } else {
        CfButton(onClick = { open = true }) { Text("Show banner") }
    }
}

@Composable
fun AlertActionExample() {
    CfAlert(title = "Build failed", tone = CfTone.Danger) {
        Text("2 of 214 tests failed.")
        CfButton(onClick = {}, variant = CfButtonVariant.Secondary, size = CfSize.Sm) { Text("Run again") }
    }
}

val AlertPage = Page(
    "Alert",
    listOf(
        Example("Basic") { AlertExample() },
        Example("Tones") { AlertTonesExample() },
        Example("Icon") { AlertIconExample() },
        Example("Dismissible") { AlertDismissibleExample() },
        Example("Page banner") { AlertBannerExample() },
        Example("With an action") { AlertActionExample() },
    ),
)
