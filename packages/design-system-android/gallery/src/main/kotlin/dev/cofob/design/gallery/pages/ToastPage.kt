package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.error
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfToastAction
import dev.cofob.design.CfToastHost
import dev.cofob.design.CfToastState
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import dev.cofob.design.rememberCfToastState
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** An example with the toasts at its end. In an app, one host is at the bottom of the screen. */
@Composable
private fun WithToasts(duration: Duration = 5.seconds, content: @Composable (CfToastState) -> Unit) {
    val toasts = rememberCfToastState(duration)
    Column {
        content(toasts)
        CfToastHost(toasts)
    }
}

@Composable
fun ToastExample() {
    WithToasts { toasts ->
        CfButton(onClick = { toasts.show("Changes saved", "The new version is live.") }) { Text("Save changes") }
    }
}

@Composable
fun ToastTonesExample() {
    WithToasts { toasts ->
        Wrap {
            CfButton(onClick = { toasts.show("Backup finished", tone = CfTone.Success) }) { Text("Success") }
            CfButton(onClick = { toasts.show("Storage is almost full", tone = CfTone.Warning) }) { Text("Warning") }
            CfButton(onClick = { toasts.show("Backup failed", tone = CfTone.Danger) }) { Text("Danger") }
        }
    }
}

@Composable
fun ToastActionExample() {
    var archived by remember { mutableStateOf(false) }
    WithToasts { toasts ->
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(if (archived) "Archived" else "Active")
            CfButton(onClick = {
                archived = true
                toasts.show("Note archived", action = CfToastAction("Undo") { archived = false })
            }) { Text("Archive note") }
        }
    }
}

@Composable
fun ToastTaskExample() {
    val scope = rememberCoroutineScope()
    WithToasts { toasts ->
        Wrap {
            CfButton(onClick = {
                scope.launch {
                    toasts.track("Publishing the site", { "$it pages published" }, { "The site was not published" }) {
                        delay(1500)
                        12
                    }
                }
            }) { Text("Publish site") }
            CfButton(
                onClick = {
                    scope.launch {
                        toasts.track<Unit>("Importing notes", { "Notes imported" }, { "Import failed. ${it.message}" }) {
                            delay(1500)
                            error("The file is empty.")
                        }
                    }
                },
                variant = CfButtonVariant.Secondary,
            ) { Text("Import notes") }
        }
    }
}

@Composable
fun ToastUpdateExample() {
    val scope = rememberCoroutineScope()
    WithToasts { toasts ->
        CfButton(onClick = {
            scope.launch {
                val toast = toasts.show("Uploading photos", "0 of 3", pending = true)
                for (count in 1..3) {
                    delay(600)
                    toast.description = "$count of 3"
                }
                toast.title = "Photos uploaded"
                toast.description = null
                toast.tone = CfTone.Success
                toast.pending = false
            }
        }) { Text("Upload photos") }
    }
}

@Composable
fun ToastDurationExample() {
    WithToasts(duration = 2.seconds) { toasts ->
        Wrap {
            CfButton(onClick = { toasts.show("Link copied") }) { Text("Copy link") }
            CfButton(onClick = { toasts.show("Offline", duration = null) }, variant = CfButtonVariant.Secondary) {
                Text("Go offline")
            }
        }
    }
}

val ToastPage = Page(
    "Toast",
    listOf(
        Example("Basic") { ToastExample() },
        Example("Tones") { ToastTonesExample() },
        Example("With an action") { ToastActionExample() },
        Example("Running task") { ToastTaskExample() },
        Example("Update a toast") { ToastUpdateExample() },
        Example("Duration") { ToastDurationExample() },
    ),
)
