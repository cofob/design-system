package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.maxLengthTrim
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAttachment
import dev.cofob.design.CfAttachmentList
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfMessageComposer
import dev.cofob.design.CfMessageQuote
import dev.cofob.design.CfMessageSuggestion
import dev.cofob.design.CfMessageSuggestions
import dev.cofob.design.CfSize
import dev.cofob.design.CfTag
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import kotlinx.coroutines.delay

@Composable
fun MessageComposerExample() {
    var sent by remember { mutableStateOf("nothing") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfMessageComposer(onSend = {
            sent = it
            true
        })
        Text("Sent: $sent")
    }
}

@Composable
fun MessageComposerAsyncExample() {
    var error by remember { mutableStateOf<String?>(null) }
    var attempts by remember { mutableIntStateOf(0) }
    CfMessageComposer(
        label = "Reply",
        state = rememberTextFieldState("I will be late."),
        error = error,
        onSend = {
            error = null
            delay(1000)
            attempts++
            if (attempts == 1) error = "The message was not sent. Send it again."
            attempts > 1
        },
    )
}

@Composable
fun MessageComposerControlledExample() {
    val draft = rememberTextFieldState("Thank you!")
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfMessageComposer({ true }, state = draft, label = "Answer", inputTransformation = InputTransformation.maxLengthTrim(200))
        Wrap {
            CfButton(
                { draft.setTextAndPlaceCursorAtEnd("I will check it.") },
                variant = CfButtonVariant.Secondary,
                size = CfSize.Sm,
            ) { Text("Use a template") }
            Text("${draft.text.length} of 200")
        }
    }
}

@Composable
fun MessageComposerActionsExample() {
    val draft = rememberTextFieldState()
    CfMessageComposer(
        { true },
        state = draft,
        label = "Comment",
        actions = {
            CfIconButton({ draft.edit { append("🙂") } }, "Add a smile", variant = CfButtonVariant.Ghost) {
                Icon(Icons.Smile, contentDescription = null)
            }
        },
    )
}

@Composable
fun MessageComposerSuggestionsExample() {
    val people = listOf(
        CfMessageSuggestion("ada", "Ada Green", "Design", "@Ada"),
        CfMessageSuggestion("bo", "Bo Lind", "Support", "@Bo"),
        CfMessageSuggestion("mira", "Mira Rao", "Development", "@Mira"),
    )
    val draft = rememberTextFieldState()
    CfMessageComposer(
        { true },
        state = draft,
        placeholder = "Write @ to name a person",
        suggestions = listOf(
            CfMessageSuggestions("@", "People") { query -> people.filter { it.label.startsWith(query, ignoreCase = true) } },
        ),
        resultsLabel = { "People: $it" },
        actions = {
            CfIconButton({ draft.edit { append("@") } }, "Name a person", variant = CfButtonVariant.Ghost) {
                Icon(Icons.AtSign, contentDescription = null)
            }
        },
    )
}

@Composable
fun MessageComposerAttachmentsExample() {
    var files by remember { mutableStateOf(emptyList<String>()) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        if (files.isNotEmpty()) Wrap { files.forEach { CfTag(it) } }
        CfMessageComposer(
            label = "Message with files",
            allowEmpty = files.isNotEmpty(),
            onSend = {
                files = emptyList()
                true
            },
            actions = {
                CfIconButton({ files += "photo-${files.size + 1}.jpg" }, "Attach a photo", variant = CfButtonVariant.Ghost) {
                    Icon(Icons.Paperclip, contentDescription = null)
                }
            },
        )
    }
}

@Composable
fun MessageComposerStatesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfMessageComposer({ true }, state = rememberTextFieldState("I will be late."), label = "Message to Mira", pending = true)
        CfMessageComposer({ true }, label = "Message to a closed chat", placeholder = "This chat is closed", enabled = false)
    }
}

@Composable
fun MessageComposerLabelsExample() {
    CfMessageComposer({ true }, label = "Nachricht", placeholder = "Nachricht schreiben", sendLabel = "Senden")
}

@Composable
fun MessageComposerReplyExample() {
    var quoted by remember { mutableStateOf(true) }
    CfMessageComposer(
        label = "Answer",
        header = if (quoted) {
            { CfMessageQuote("Ada", "Can you bring the map?", onRemove = { quoted = false }) }
        } else {
            null
        },
        onSend = {
            quoted = false
            true
        },
    )
}

@Composable
fun MessageComposerFilesExample() {
    var files by remember { mutableStateOf(listOf(CfAttachment("1", "Route.pdf", size = 48_200))) }
    CfMessageComposer(
        label = "Message with files",
        allowEmpty = files.isNotEmpty(),
        header = if (files.isNotEmpty()) {
            { CfAttachmentList(files, onRemove = { id -> files = files.filter { it.id != id } }) }
        } else {
            null
        },
        onFiles = { added -> files += added.map { CfAttachment("$it", it.lastPathSegment ?: "File") } },
        onSend = {
            files = emptyList()
            true
        },
    )
}

@Composable
fun MessageComposerFormattingExample() {
    CfMessageComposer(
        { true },
        state = rememberTextFieldState("We start at **eleven**."),
        label = "Formatted message",
        formatting = true,
    )
}

val MessageComposerPage = Page(
    "MessageComposer",
    listOf(
        Example("Basic") { MessageComposerExample() },
        Example("Pending and error") { MessageComposerAsyncExample() },
        Example("Controlled") { MessageComposerControlledExample() },
        Example("More buttons") { MessageComposerActionsExample() },
        Example("Suggestions") { MessageComposerSuggestionsExample() },
        Example("Attachments") { MessageComposerAttachmentsExample() },
        Example("States") { MessageComposerStatesExample() },
        Example("Translated") { MessageComposerLabelsExample() },
        Example("Answer to a message") { MessageComposerReplyExample() },
        Example("Pasted and dropped files") { MessageComposerFilesExample() },
        Example("Formatting") { MessageComposerFormattingExample() },
    ),
)
