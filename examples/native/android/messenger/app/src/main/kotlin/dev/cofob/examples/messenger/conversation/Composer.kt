package dev.cofob.examples.messenger.conversation

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.OpenMultipleDocuments
import androidx.activity.result.contract.ActivityResultContracts.PickMultipleVisualMedia
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSerializable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import dev.cofob.design.CfAttachment
import dev.cofob.design.CfAttachmentList
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfDropdownMenu
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfMenuItem
import dev.cofob.design.CfMessageComposer
import dev.cofob.design.CfMessageQuote
import dev.cofob.design.CfMessageSuggestion
import dev.cofob.design.CfMessageSuggestions
import dev.cofob.design.CfPlacement
import dev.cofob.design.CfTone
import dev.cofob.design.CofobTheme
import dev.cofob.design.toggleTextMark
import dev.cofob.examples.messenger.App
import dev.cofob.examples.messenger.AppDialog
import dev.cofob.examples.messenger.AppIcon
import dev.cofob.examples.messenger.R
import dev.cofob.examples.messenger.authorName
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.ChatKind
import dev.cofob.examples.messenger.data.Content
import dev.cofob.examples.messenger.data.FileItem
import dev.cofob.examples.messenger.data.ME
import dev.cofob.examples.messenger.data.Message
import dev.cofob.examples.messenger.data.Photo
import dev.cofob.examples.messenger.data.Video
import dev.cofob.examples.messenger.data.emojis
import dev.cofob.examples.messenger.data.people
import dev.cofob.examples.messenger.rememberPicture
import dev.cofob.examples.messenger.store.StoredFile
import dev.cofob.examples.messenger.store.TooLargeException
import dev.cofob.examples.messenger.store.createId
import dev.cofob.examples.messenger.summarize
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch
import kotlinx.serialization.builtins.ListSerializer
import java.io.IOException
import kotlin.time.Duration.Companion.milliseconds

private val marks = mapOf("bold" to "**", "italic" to "*", "strike" to "~~", "code" to "`")

private fun attachMenu(chat: Chat) = buildList {
    fun add(id: String, label: String, icon: Int, submenu: List<CfMenuItem> = emptyList()) =
        add(CfMenuItem(id, label, { AppIcon(icon) }, submenu = submenu))
    add("photo", "Photo or video", R.drawable.ic_image)
    add("file", "File", R.drawable.ic_file)
    if (chat.kind == ChatKind.Group) add("poll", "Poll", R.drawable.ic_chart_no_axes_column)
    add("place", "Place", R.drawable.ic_map_pin)
    add("contact", "Contact", R.drawable.ic_contact)
    val formats = listOf(
        CfMenuItem("bold", "Bold", shortcut = "mod+b"),
        CfMenuItem("italic", "Italic", shortcut = "mod+i"),
        CfMenuItem("strike", "Strikethrough", shortcut = "mod+shift+x"),
        CfMenuItem("code", "Code", shortcut = "mod+shift+m"),
    )
    add("format", "Format text", R.drawable.ic_type, formats)
}

private fun suggestions(chat: Chat) = listOf(
    CfMessageSuggestions("@", "People") { query ->
        chat.members.mapNotNull { people[it.id] }
            .filter { "${it.name} ${it.username}".contains(query, ignoreCase = true) }
            .map { CfMessageSuggestion(it.id, it.name, "@${it.username}", "@${it.username}") }
    },
    CfMessageSuggestions(":", "Emoji") { query ->
        val found = if (query.length < 2) emptyList() else emojis.filter { "${it.label} ${it.keywords}".contains(query, ignoreCase = true) }
        found.take(6).map { CfMessageSuggestion(it.id, it.label, text = it.id, leading = { Text(it.id) }) }
    },
)

/** Photos become an album, one video a player, and the others a list of files. */
private fun toContent(text: String, uploads: List<StoredFile>): Content {
    val (photos, others) = uploads.partition { it.isPhoto }
    val video = others.singleOrNull()?.takeIf { it.type.startsWith("video/") }
    return Content(
        text = text,
        photos = photos.map { Photo(it.src, it.name, it.width, it.height) },
        video = video?.let { Video(it.src, it.name) },
        files = if (video == null) others.map { FileItem(createId(), it.name, it.size, it.src) } else emptyList(),
    )
}

/**
 * The text field of a chat, or the recorder.
 *
 * @param editing message that the user changes. While it is not null, the draft waits.
 */
@Composable
fun Composer(app: App, chat: Chat, messages: List<Message>, editing: Message?, onEdit: (String?) -> Unit) {
    val messenger = app.messenger
    val draft = rememberTextFieldState(chat.draft)
    val change = rememberTextFieldState()
    val field = if (editing == null) draft else change
    val focus = remember { FocusRequester() }
    var recording by rememberSaveable { mutableStateOf(false) }
    var uploads by rememberSerializable(stateSerializer = ListSerializer(StoredFile.serializer())) { mutableStateOf(emptyList()) }
    val reply = chat.replyTo?.let { id -> messages.find { it.id == id } }

    SaveDraft(app, chat, draft)
    LaunchedEffect(editing?.id) { editing?.let { change.setTextAndPlaceCursorAtEnd(it.content.text) } }
    val target = editing?.id ?: chat.replyTo
    var lastTarget by rememberSaveable { mutableStateOf(target) }
    LaunchedEffect(target) {
        if (target != null && target != lastTarget) focus.requestFocus()
        lastTarget = target
    }

    val scope = rememberCoroutineScope()
    val addFiles = { uris: List<android.net.Uri> ->
        scope.launch {
            for (uri in uris) {
                try {
                    uploads += messenger.files.add(uri)
                } catch (_: TooLargeException) {
                    app.toasts.show("The limit for a file is 25 MB", tone = CfTone.Warning)
                } catch (_: IOException) {
                    app.toasts.show("The file cannot be read", tone = CfTone.Danger)
                }
            }
        }
        Unit
    }
    val cancel = {
        if (editing != null) onEdit(null) else messenger.updateChat(chat.id) { it.copy(replyTo = null) }
    }

    if (recording) {
        Recorder(messenger.files, onCancel = { recording = false }) { voice ->
            recording = false
            messenger.send(chat.id, Content(voice = voice))
        }
        return
    }
    val keys = Modifier
        .onPreviewKeyEvent { event ->
            val last = messages.lastOrNull { it.author == ME }
            val edits = event.key == Key.DirectionUp && editing == null && draft.text.isEmpty() && uploads.isEmpty() && last?.canEdit == true
            if (edits && event.type == KeyEventType.KeyDown) onEdit(last.id)
            edits
        }
        .onKeyEvent { event ->
            val closes = event.key == Key.Escape && (editing != null || reply != null)
            if (closes && event.type == KeyEventType.KeyDown) cancel()
            closes
        }
    CfMessageComposer(
        onSend = { text ->
            if (editing == null) {
                messenger.send(chat.id, toContent(text, uploads))
                uploads = emptyList()
            } else {
                messenger.edit(chat.id, editing.id, text)
                onEdit(null)
            }
            true
        },
        keys,
        field,
        sendLabel = if (editing == null) "Send" else "Save",
        allowEmpty = editing == null && uploads.isNotEmpty(),
        header = if (editing == null && reply == null && uploads.isEmpty()) {
            null
        } else {
            {
                Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
                    if (editing != null) {
                        CfMessageQuote("Edit message", summarize(editing), onRemove = cancel, removeLabel = "Cancel editing")
                    } else if (reply != null) {
                        CfMessageQuote(authorName(chat, reply), summarize(reply), onRemove = cancel, removeLabel = "Cancel reply")
                    }
                    if (editing == null && uploads.isNotEmpty()) {
                        Uploads(app, uploads) { removed ->
                            uploads -= removed
                            messenger.files.remove(removed.src)
                        }
                    }
                }
            }
        },
        actions = {
            if (editing == null) AttachButton(app, chat, field, focus, addFiles)
            EmojiButton({ field.edit { replace(selection.min, selection.max, it) } }) { messenger.send(chat.id, Content(sticker = it)) }
            if (editing == null && draft.text.isBlank() && uploads.isEmpty()) {
                CfIconButton({ recording = true }, "Voice message", variant = CfButtonVariant.Ghost) { AppIcon(R.drawable.ic_mic) }
            }
        },
        onFiles = addFiles.takeIf { editing == null },
        formatting = true,
        suggestions = remember(chat.members) { suggestions(chat) },
        focusRequester = focus,
    )
}

/** Saves the text after a pause and when the chat closes. */
@Composable
private fun SaveDraft(app: App, chat: Chat, draft: TextFieldState) {
    val sent by rememberUpdatedState(app.messenger.chat(chat.id)?.draft)
    fun save() {
        val text = draft.text.toString()
        if (text != sent) app.messenger.updateChat(chat.id) { it.copy(draft = text) }
    }
    LaunchedEffect(draft) {
        snapshotFlow { draft.text.toString() }.collectLatest {
            delay(400.milliseconds)
            save()
        }
    }
    DisposableEffect(draft) { onDispose(::save) }
}

@Composable
private fun Uploads(app: App, uploads: List<StoredFile>, onRemove: (StoredFile) -> Unit) {
    val items = uploads.map { CfAttachment(it.src, it.name, it.size, if (it.isPhoto) rememberPicture(app.messenger.files, it.src) else null) }
    CfAttachmentList(items, onRemove = { src -> uploads.find { it.src == src }?.let(onRemove) })
}

@Composable
private fun AttachButton(app: App, chat: Chat, field: TextFieldState, focus: FocusRequester, onFiles: (List<android.net.Uri>) -> Unit) = Box {
    var open by remember { mutableStateOf(false) }
    val photos = rememberLauncherForActivityResult(PickMultipleVisualMedia(), onFiles)
    val documents = rememberLauncherForActivityResult(OpenMultipleDocuments(), onFiles)
    CfIconButton({ open = true }, "Attach", variant = CfButtonVariant.Ghost) { AppIcon(R.drawable.ic_paperclip) }
    CfDropdownMenu(
        open,
        { open = false },
        attachMenu(chat),
        { item ->
            when (item.id) {
                "photo" -> photos.launch(PickVisualMediaRequest())

                "file" -> documents.launch(arrayOf("*/*"))

                "poll" -> app.navigator.dialog = AppDialog.NewPoll(chat.id)

                "place" -> app.navigator.dialog = AppDialog.SendPlace(chat.id)

                "contact" -> app.navigator.dialog = AppDialog.SendContact(chat.id)

                else -> marks[item.id]?.let {
                    focus.requestFocus()
                    field.toggleTextMark(it)
                }
            }
        },
        placement = CfPlacement.Top,
    )
}
