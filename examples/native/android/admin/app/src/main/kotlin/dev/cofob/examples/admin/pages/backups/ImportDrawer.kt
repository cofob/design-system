package dev.cofob.examples.admin.pages.backups

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import dev.cofob.design.CfButton
import dev.cofob.design.CfCombobox
import dev.cofob.design.CfDrawer
import dev.cofob.design.CfFileUpload
import dev.cofob.design.CfOption
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.components.Stack

private const val MAX_FILES = 5
private const val MAX_SIZE = 2_000_000_000L

@Composable
fun ImportDrawer(app: App, onClose: () -> Unit) {
    val form = app.store.import
    val close = {
        form.removeComplete()
        onClose()
    }
    CfDrawer(close, "Import backup") {
        Stack {
            CfCombobox(
                app.store.services.items.map { it.id }.sorted().map { CfOption(it, it) },
                form.serviceId,
                { form.serviceId = it },
                "Service",
                enabled = !form.started,
                required = true,
            )
            CfFileUpload(
                form.files,
                form::choose,
                "Files",
                multiple = true,
                maxFiles = MAX_FILES,
                maxSize = MAX_SIZE,
                hint = "Up to 5 files with the ending zst, zip, or sql. 2 GB each.",
                error = form.error,
                fileState = form::state,
                onRetry = form::upload,
            )
            CfButton(
                { form.waiting.forEach(form::upload) },
                enabled = form.serviceId != null && form.waiting.isNotEmpty(),
                loading = form.uploading,
            ) { Text("Upload") }
        }
    }
}
