package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.cofob.design.CfAttachment
import dev.cofob.design.CfAttachmentLabels
import dev.cofob.design.CfAttachmentList
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.heart

@Composable
fun AttachmentListExample() {
    CfAttachmentList(
        listOf(
            CfAttachment("1", "Route.pdf", size = 48_200),
            CfAttachment("2", "Heart.webp", size = 2_100, thumbnail = heart()),
        ),
        onClick = {},
    )
}

@Composable
fun AttachmentListUploadExample() {
    var items by remember {
        mutableStateOf(
            listOf(
                CfAttachment("1", "Plan.zip", progress = 0.4f),
                CfAttachment("2", "Minutes.docx", error = "There is no connection."),
            ),
        )
    }
    CfAttachmentList(
        items,
        label = "Files to send",
        onRemove = { id -> items = items.filter { it.id != id } },
        onRetry = { id -> items = items.map { if (it.id == id) CfAttachment(id, it.name, progress = 0f) else it } },
        labels = CfAttachmentLabels({ "Do not send $it" }, { "Upload $it again" }),
    )
}

val AttachmentListPage = Page(
    "AttachmentList",
    listOf(
        Example("Basic") { AttachmentListExample() },
        Example("Upload") { AttachmentListUploadExample() },
    ),
)
