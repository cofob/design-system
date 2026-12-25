package dev.cofob.examples.messenger.conversation

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSerializable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.currentStateAsState
import dev.cofob.design.CfActionBar
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfDropdownMenu
import dev.cofob.design.CfMessageQuote
import dev.cofob.design.CfPanel
import dev.cofob.design.CfSearchField
import dev.cofob.design.CfSize
import dev.cofob.design.CfTypography
import dev.cofob.design.CofobTheme
import dev.cofob.examples.messenger.App
import dev.cofob.examples.messenger.AppDialog
import dev.cofob.examples.messenger.ChatAvatar
import dev.cofob.examples.messenger.R
import dev.cofob.examples.messenger.Target
import dev.cofob.examples.messenger.chats.IconAction
import dev.cofob.examples.messenger.chats.chatMenu
import dev.cofob.examples.messenger.chats.runChatAction
import dev.cofob.examples.messenger.countMessages
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.Message
import dev.cofob.examples.messenger.data.MessengerState
import dev.cofob.examples.messenger.describeChat
import dev.cofob.examples.messenger.store.typingNames
import dev.cofob.examples.messenger.store.unread
import dev.cofob.examples.messenger.summarize
import kotlinx.serialization.builtins.SetSerializer
import kotlinx.serialization.builtins.nullable
import kotlinx.serialization.builtins.serializer

/** @param back shows a button that goes to the list of chats. */
@Composable
fun Conversation(app: App, state: MessengerState, chat: Chat, back: Boolean, infoOpen: Boolean, onInfo: () -> Unit) {
    val messages = state.messages(chat.id)
    val typing = state.typingNames(chat.id)
    val unreadFrom by rememberSaveable { mutableStateOf(state.unread(chat).first) }
    var selected by rememberSerializable(stateSerializer = SetSerializer(String.serializer()).nullable) { mutableStateOf<Set<String>?>(null) }
    var editing by rememberSaveable { mutableStateOf<String?>(null) }
    var searching by rememberSaveable { mutableStateOf(false) }
    val clipboard = LocalClipboard.current
    val scope = rememberCoroutineScope()
    val actions = remember(app, chat.id) {
        MessageActions(app, chat.id, clipboard, scope, onEdit = { editing = it }, onSelect = { selected = setOf(it) })
    }

    val lifecycle by LocalLifecycleOwner.current.lifecycle.currentStateAsState()
    LaunchedEffect(messages.lastOrNull()?.id, lifecycle) {
        if (lifecycle.isAtLeast(Lifecycle.State.STARTED)) {
            app.messenger.markRead(chat.id)
            app.notifications.cancel(chat.id)
        }
    }

    BackHandler(searching) { searching = false }
    BackHandler(selected != null) { selected = null }
    val escape = Modifier.onKeyEvent { event ->
        val closes = event.key == Key.Escape && event.type == KeyEventType.KeyDown && (selected != null || searching)
        if (closes) if (selected != null) selected = null else searching = false
        closes
    }

    CfPanel(
        escape,
        title = chat.title,
        description = describeChat(chat, typing),
        padded = false,
        scrollable = false,
        leading = {
            Row(verticalAlignment = Alignment.CenterVertically) {
                if (back) IconAction("Back to chats", R.drawable.ic_arrow_left, onClick = app.navigator::close)
                ChatAvatar(app.messenger.files, chat, CfSize.Sm)
            }
        },
        actions = {
            IconAction("Search in this chat", R.drawable.ic_search) { searching = !searching }
            IconAction(if (infoOpen) "Close information" else "Information", R.drawable.ic_panel_right, onClick = onInfo)
            Box {
                var open by remember { mutableStateOf(false) }
                IconAction("Chat menu", R.drawable.ic_ellipsis_vertical) { open = true }
                CfDropdownMenu(open, { open = false }, chatMenu(state, chat), { app.runChatAction(chat, it.id) })
            }
        },
        footer = {
            val chosen = selected
            when {
                chosen != null -> Selection(app, chat, messages.filter { it.id in chosen }, actions) { selected = null }

                chat.canWrite -> Composer(app, chat, messages, messages.find { it.id == editing }) { editing = it }

                else -> CfButton(
                    { app.messenger.updateChat(chat.id) { it.copy(muted = !chat.muted) } },
                    Modifier.fillMaxWidth(),
                    CfButtonVariant.Ghost,
                ) { Text(if (chat.muted) "Unmute" else "Mute") }
            }
        },
    ) {
        val pinned = messages.lastOrNull { it.id in chat.pinnedMessages }
        if (searching) {
            SearchBar(app, chat, messages) { searching = false }
        } else if (pinned != null) {
            CfMessageQuote(
                "Pinned message",
                summarize(pinned),
                Modifier.fillMaxWidth().padding(CofobTheme.metrics.space2),
                onClick = { app.navigator.target = Target(chat.id, pinned.id) },
                onRemove = if (chat.canWrite) ({ app.messenger.togglePin(chat.id, pinned.id) }) else null,
                removeLabel = "Unpin",
            )
        }
        Thread(app, chat, messages, typing, unreadFrom, selected, { selected = it }, actions, Modifier.weight(1f))
    }
}

@Composable
private fun Selection(app: App, chat: Chat, messages: List<Message>, actions: MessageActions, onClose: () -> Unit) {
    val any = messages.isNotEmpty()
    val ids = messages.mapTo(mutableSetOf()) { it.id }
    CfActionBar(
        {
            IconAction("Copy", R.drawable.ic_copy, any) {
                actions.copy(messages)
                onClose()
            }
            IconAction("Forward", R.drawable.ic_forward, any) {
                app.navigator.dialog = AppDialog.Forward(chat.id, ids)
                onClose()
            }
            IconAction("Delete", R.drawable.ic_trash_2, any) {
                actions.remove(ids)
                onClose()
            }
            IconAction("Cancel", R.drawable.ic_x, onClick = onClose)
        },
    ) { Text(countMessages(messages.size)) }
}

/** Finds text in the chat, from the newest message to the oldest one. */
@Composable
private fun SearchBar(app: App, chat: Chat, messages: List<Message>, onClose: () -> Unit) {
    val field: TextFieldState = rememberTextFieldState()
    val query = field.text.trim().toString()
    val found = remember(messages, query) {
        if (query.isEmpty()) emptyList() else messages.filter { it.content.text.contains(query, ignoreCase = true) }.map { it.id }.asReversed()
    }
    /** Index of the shown result, or -1. */
    var current by remember(query) { mutableIntStateOf(-1) }
    fun show(index: Int) {
        if (found.isEmpty()) return
        current = index.mod(found.size)
        app.navigator.target = Target(chat.id, found[current])
    }
    val focus = remember { FocusRequester() }
    LaunchedEffect(focus) { focus.requestFocus() }
    val space = CofobTheme.metrics.space2
    Row(Modifier.fillMaxWidth().padding(space), Arrangement.spacedBy(space), Alignment.CenterVertically) {
        CfSearchField(
            field,
            Modifier.weight(1f).focusRequester(focus).semantics { contentDescription = "Search in this chat" },
            size = CfSize.Sm,
            placeholder = "Search",
            onSearch = { show(current + 1) },
        )
        val status = when {
            query.isEmpty() -> ""
            found.isEmpty() -> "No results"
            current < 0 -> "${found.size} found"
            else -> "${current + 1} of ${found.size}"
        }
        Text(status, Modifier.semantics { liveRegion = LiveRegionMode.Polite }, style = CfTypography.textSm)
        IconAction("Older result", R.drawable.ic_chevron_up, found.isNotEmpty()) { show(current + 1) }
        IconAction("Newer result", R.drawable.ic_chevron_down, found.isNotEmpty()) { show(if (current < 0) 0 else current - 1) }
        IconAction("Close search", R.drawable.ic_x, onClick = onClose)
    }
}
