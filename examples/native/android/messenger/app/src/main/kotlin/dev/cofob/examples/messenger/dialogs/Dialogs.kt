package dev.cofob.examples.messenger.dialogs

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfCheckbox
import dev.cofob.design.CfCombobox
import dev.cofob.design.CfDialog
import dev.cofob.design.CfEmojiPicker
import dev.cofob.design.CfLink
import dev.cofob.design.CfListbox
import dev.cofob.design.CfListboxItem
import dev.cofob.design.CfOption
import dev.cofob.design.CfSearchField
import dev.cofob.design.CfSize
import dev.cofob.design.CfTextField
import dev.cofob.design.CfTone
import dev.cofob.design.CofobTheme
import dev.cofob.examples.messenger.App
import dev.cofob.examples.messenger.AppDialog
import dev.cofob.examples.messenger.ChatAvatar
import dev.cofob.examples.messenger.PersonAvatar
import dev.cofob.examples.messenger.R
import dev.cofob.examples.messenger.StickerPicture
import dev.cofob.examples.messenger.chats.IconAction
import dev.cofob.examples.messenger.countMessages
import dev.cofob.examples.messenger.data.Content
import dev.cofob.examples.messenger.data.MessengerState
import dev.cofob.examples.messenger.data.Place
import dev.cofob.examples.messenger.data.Poll
import dev.cofob.examples.messenger.data.PollOption
import dev.cofob.examples.messenger.data.contacts
import dev.cofob.examples.messenger.data.emojiGroups
import dev.cofob.examples.messenger.data.findSticker
import dev.cofob.examples.messenger.data.stickerGroups
import dev.cofob.examples.messenger.store.createId
import dev.cofob.examples.messenger.store.sortedChats

@Composable
fun Dialogs(app: App, state: MessengerState) {
    val messenger = app.messenger
    val close = { app.navigator.dialog = null }
    when (val dialog = app.navigator.dialog) {
        null -> {}

        AppDialog.NewChat -> PersonDialog("New chat", close) { app.navigator.open(messenger.chatWith(it)) }

        AppDialog.NewGroup -> GroupDialog(close) { name, members -> app.navigator.open(messenger.createGroup(name, members)) }

        AppDialog.Settings -> SettingsDialog(app, state, close)

        is AppDialog.Forward -> ForwardDialog(app, state, dialog, close)

        is AppDialog.Reaction -> CfDialog(close, "React", size = CfSize.Sm) {
            CfEmojiPicker(emojiGroups, {
                close()
                messenger.toggleReaction(dialog.chat, dialog.message, it.id)
            })
        }

        is AppDialog.NewPoll -> PollDialog(close) { messenger.send(dialog.chat, Content(poll = it)) }

        is AppDialog.SendPlace -> PlaceDialog(close) { messenger.send(dialog.chat, Content(place = it)) }

        is AppDialog.SendContact -> PersonDialog("Send a contact", close) { messenger.send(dialog.chat, Content(contact = it)) }

        is AppDialog.AddMembers -> {
            val known = state.chats[dialog.chat]?.members.orEmpty().map { it.id }
            MembersDialog(known, close) { messenger.addMembers(dialog.chat, it) }
        }

        is AppDialog.ShowSticker -> StickerDialog(dialog.id, close)
    }
}

/** A dialog with fields and one button. The errors show after the first click on it. */
@Composable
private fun FormDialog(
    title: String,
    submitLabel: String,
    valid: Boolean,
    onClose: () -> Unit,
    onSubmit: () -> Unit,
    content: @Composable ColumnScope.(showErrors: Boolean) -> Unit,
) {
    var showErrors by remember { mutableStateOf(false) }
    val submit = {
        showErrors = true
        if (valid) {
            onClose()
            onSubmit()
        }
    }
    CfDialog(onClose, title, size = CfSize.Sm, footer = { CfButton(submit) { Text(submitLabel) } }) {
        Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space4)) { content(showErrors) }
    }
}

private val TextFieldState.value get() = text.trim().toString()

@Composable
private fun RequiredField(state: TextFieldState, label: String, showErrors: Boolean, maxLength: Int? = null, trailing: (@Composable () -> Unit)? = null) =
    CfTextField(
        state,
        label = label,
        required = true,
        error = if (showErrors && state.value.isEmpty()) "Fill in this field" else null,
        maxLength = maxLength,
        trailing = trailing,
    )

@Composable
private fun PersonDialog(title: String, onClose: () -> Unit, onSelect: (String) -> Unit) = CfDialog(onClose, title, size = CfSize.Sm) {
    val items = contacts.map { CfListboxItem(it.id, it.name, "@${it.username}", leading = { PersonAvatar(it.id) }) }
    CfListbox(items, emptySet(), { selected ->
        onClose()
        onSelect(selected.first())
    }, "People")
}

@Composable
private fun ForwardDialog(app: App, state: MessengerState, dialog: AppDialog.Forward, onClose: () -> Unit) =
    CfDialog(onClose, "Forward ${countMessages(dialog.messages.size)}", size = CfSize.Sm) {
        val query = rememberTextFieldState()
        Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
            CfSearchField(query, Modifier.semantics { contentDescription = "Search chats" }, placeholder = "Search")
            val items = state.sortedChats()
                .filter { it.canWrite && it.title.contains(query.value, ignoreCase = true) }
                .map { CfListboxItem(it.id, it.title, leading = { ChatAvatar(app.messenger.files, it, CfSize.Sm) }) }
            CfListbox(items, emptySet(), { selected ->
                val to = selected.first()
                onClose()
                app.messenger.forward(dialog.chat, dialog.messages, to)
                if (to == "saved") app.toasts.show("Saved", tone = CfTone.Success) else app.navigator.open(to)
            }, "Chats")
        }
    }

private fun options(without: List<String> = emptyList()) = contacts.filter { it.id !in without }.map { CfOption(it.id, it.name) }

@Composable
private fun GroupDialog(onClose: () -> Unit, onCreate: (String, Set<String>) -> Unit) {
    val name = rememberTextFieldState()
    var members by remember { mutableStateOf(emptySet<String>()) }
    FormDialog("New group", "Create", name.value.isNotEmpty() && members.isNotEmpty(), onClose, { onCreate(name.value, members) }) { showErrors ->
        RequiredField(name, "Name", showErrors, maxLength = 60)
        val error = if (showErrors && members.isEmpty()) "Select a person" else null
        CfCombobox(options(), members, { members = it }, "Members", required = true, error = error)
    }
}

@Composable
private fun MembersDialog(known: List<String>, onClose: () -> Unit, onAdd: (Set<String>) -> Unit) {
    var members by remember { mutableStateOf(emptySet<String>()) }
    FormDialog("Add members", "Add", members.isNotEmpty(), onClose, { onAdd(members) }) { showErrors ->
        val error = if (showErrors && members.isEmpty()) "Select a person" else null
        CfCombobox(options(known), members, { members = it }, "Members", error = error)
    }
}

@Composable
private fun PollDialog(onClose: () -> Unit, onSend: (Poll) -> Unit) {
    val question = rememberTextFieldState()
    val options = remember { mutableStateListOf(TextFieldState(), TextFieldState()) }
    var multiple by remember { mutableStateOf(false) }
    val valid = question.value.isNotEmpty() && options.all { it.value.isNotEmpty() }
    val send = { onSend(Poll(question.value, options.map { PollOption(createId(), it.value) }, multiple)) }
    FormDialog("New poll", "Send", valid, onClose, send) { showErrors ->
        RequiredField(question, "Question", showErrors)
        options.forEachIndexed { index, option ->
            val remove: (@Composable () -> Unit)? = if (options.size > 2) {
                { IconAction("Remove option ${index + 1}", R.drawable.ic_x) { options.remove(option) } }
            } else {
                null
            }
            RequiredField(option, "Option ${index + 1}", showErrors, trailing = remove)
        }
        if (options.size < 8) {
            CfButton({ options += TextFieldState() }, variant = CfButtonVariant.Secondary, size = CfSize.Sm) { Text("Add option") }
        }
        CfCheckbox(multiple, { multiple = it }, "Several answers")
    }
}

@Composable
private fun PlaceDialog(onClose: () -> Unit, onSend: (Place) -> Unit) {
    val name = rememberTextFieldState()
    val address = rememberTextFieldState()
    val valid = name.value.isNotEmpty() && address.value.isNotEmpty()
    FormDialog("Send a place", "Send", valid, onClose, { onSend(Place(name.value, address.value)) }) { showErrors ->
        RequiredField(name, "Name", showErrors)
        RequiredField(address, "Address", showErrors)
    }
}

@Composable
private fun StickerDialog(id: String, onClose: () -> Unit) {
    val sticker = findSticker(id) ?: return
    CfDialog(onClose, sticker.label, size = CfSize.Sm) {
        Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(CofobTheme.metrics.space4), Alignment.CenterHorizontally) {
            StickerPicture(sticker, Modifier.size(192.dp))
            CfLink("Source of the sticker", stickerGroups.first { sticker in it.stickers }.source)
        }
    }
}
