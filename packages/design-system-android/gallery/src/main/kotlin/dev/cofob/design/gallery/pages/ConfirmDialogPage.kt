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
import dev.cofob.design.CfConfirmDialog
import dev.cofob.design.CfConfirmHost
import dev.cofob.design.CfConfirmState
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun ConfirmDialogExample() {
    var open by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }) { Text("Publish") }
    if (open) {
        CfConfirmDialog({ open = false }, onConfirm = {}, title = "Publish this post?", confirmLabel = "Publish")
    }
}

@Composable
fun ConfirmDialogDangerExample() {
    var open by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }, variant = CfButtonVariant.Danger) { Text("Delete project") }
    if (open) {
        CfConfirmDialog(
            { open = false },
            onConfirm = {},
            title = "Delete this project?",
            description = "You cannot undo this action.",
            tone = CfTone.Danger,
            confirmLabel = "Delete project",
            cancelLabel = "Keep project",
        )
    }
}

@Composable
fun ConfirmDialogPendingExample() {
    var open by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }) { Text("Restart server") }
    if (open) {
        CfConfirmDialog(
            { open = false },
            onConfirm = { delay(1500) },
            title = "Restart the server?",
            confirmLabel = "Restart",
        )
    }
}

@Composable
fun ConfirmDialogErrorExample() {
    var open by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }) { Text("Transfer project") }
    if (open) {
        CfConfirmDialog(
            { open = false },
            onConfirm = { error("The new owner has no account.") },
            title = "Transfer this project?",
            confirmLabel = "Transfer",
            formatError = { it.message },
        )
    }
}

@Composable
fun ConfirmDialogDetailsExample() {
    var open by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }) { Text("Remove Mira") }
    if (open) {
        CfConfirmDialog(
            { open = false },
            onConfirm = {},
            title = "Remove Mira?",
            tone = CfTone.Danger,
            confirmLabel = "Remove",
        ) { Text("Mira loses access to 3 projects.") }
    }
}

@Composable
fun ConfirmDialogFromCodeExample() {
    val confirm = remember { CfConfirmState() }
    val scope = rememberCoroutineScope()
    var status by remember { mutableStateOf("Draft saved") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(status)
        CfButton(
            onClick = {
                scope.launch {
                    val discard = confirm.ask("Discard the draft?", tone = CfTone.Danger, confirmLabel = "Discard")
                    if (discard) status = "Draft discarded"
                }
            },
            variant = CfButtonVariant.Secondary,
        ) { Text("Discard draft") }
    }
    CfConfirmHost(confirm)
}

val ConfirmDialogPage = Page(
    "ConfirmDialog",
    listOf(
        Example("Basic") { ConfirmDialogExample() },
        Example("Danger") { ConfirmDialogDangerExample() },
        Example("Pending action") { ConfirmDialogPendingExample() },
        Example("With an error") { ConfirmDialogErrorExample() },
        Example("With details") { ConfirmDialogDetailsExample() },
        Example("From code") { ConfirmDialogFromCodeExample() },
    ),
)
