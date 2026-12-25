package dev.cofob.examples.messenger.chats

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import dev.cofob.design.CfBadge
import dev.cofob.design.CfBadgeVariant
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfDropdownMenu
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfIconButtonSize
import dev.cofob.design.CfListbox
import dev.cofob.design.CfListboxItem
import dev.cofob.design.CfMenuItem
import dev.cofob.design.CfPanel
import dev.cofob.design.CfSearchField
import dev.cofob.design.CfSize
import dev.cofob.design.CfTab
import dev.cofob.design.CfTabs
import dev.cofob.design.CfTone
import dev.cofob.design.CofobTheme
import dev.cofob.examples.messenger.App
import dev.cofob.examples.messenger.AppDialog
import dev.cofob.examples.messenger.AppIcon
import dev.cofob.examples.messenger.ChatAvatar
import dev.cofob.examples.messenger.R
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.ChatKind
import dev.cofob.examples.messenger.data.ME
import dev.cofob.examples.messenger.data.Message
import dev.cofob.examples.messenger.data.MessageStatus
import dev.cofob.examples.messenger.data.MessengerState
import dev.cofob.examples.messenger.formatTime
import dev.cofob.examples.messenger.store.isEmpty
import dev.cofob.examples.messenger.store.isUnread
import dev.cofob.examples.messenger.store.sortedChats
import dev.cofob.examples.messenger.store.typingNames
import dev.cofob.examples.messenger.store.unread
import dev.cofob.examples.messenger.summarizeInChat

/** @param current the open chat of a wide window. */
@Composable
fun ChatList(app: App, state: MessengerState, current: String?) {
    val query = rememberTextFieldState()
    BackHandler(query.text.isNotEmpty()) { query.clearText() }
    CfPanel(
        padded = false,
        scrollable = false,
        toolbar = {
            CfSearchField(
                query,
                Modifier.focusRequester(app.navigator.search).semantics { contentDescription = "Search" },
                size = CfSize.Sm,
                placeholder = "Search",
            )
        },
        actions = {
            NewButton(app)
            IconAction("Settings", R.drawable.ic_settings) { app.navigator.dialog = AppDialog.Settings }
        },
    ) {
        if (query.text.isBlank()) Folders(app, state, current) else SearchResults(app, state, query.text.trim().toString())
    }
}

/** A small button of a bar. */
@Composable
fun IconAction(label: String, icon: Int, enabled: Boolean = true, onClick: () -> Unit) =
    CfIconButton(onClick, label, variant = CfButtonVariant.Ghost, size = CfIconButtonSize.Sm, enabled = enabled, tooltip = true) {
        AppIcon(icon)
    }

@Composable
private fun NewButton(app: App) = Box {
    var open by remember { mutableStateOf(false) }
    IconAction("New", R.drawable.ic_square_pen) { open = true }
    CfDropdownMenu(
        open,
        { open = false },
        listOf(CfMenuItem("chat", "New chat"), CfMenuItem("group", "New group")),
        { app.navigator.dialog = if (it.id == "chat") AppDialog.NewChat else AppDialog.NewGroup },
    )
}

private class ChatFolder(val id: String, val label: String, val chats: List<Chat>)

@Composable
private fun Folders(app: App, state: MessengerState, current: String?) {
    val folders = remember(state.chats, state.messages, state.folders, current) {
        val chats = state.sortedChats().filter { !state.isEmpty(it) || it.id == current }
        val open = chats.filter { !it.archived }
        buildList {
            add(ChatFolder("all", "All", open))
            add(ChatFolder("unread", "Unread", open.filter { state.isUnread(it) || it.id == current }))
            state.folders.forEach { folder -> add(ChatFolder(folder.id, folder.name, open.filter { it.id in folder.chats })) }
            add(ChatFolder("archive", "Archive", chats.filter { it.archived }))
        }
    }
    var selected by rememberSaveable { mutableStateOf("all") }
    val tabs = folders.map { folder ->
        CfTab(folder.id, folder.label) { Chats(app, state, folder.chats, current, "${folder.label} chats") }
    }
    CfTabs(tabs, selected.takeIf { id -> folders.any { it.id == id } } ?: "all", { selected = it }, Modifier.fillMaxSize(), "Folders")
}

@Composable
private fun Chats(app: App, state: MessengerState, chats: List<Chat>, current: String?, label: String) {
    CfPanel(padded = false) {
        if (chats.isEmpty()) CfEmptyState("No chats", Modifier.padding(CofobTheme.metrics.space3))
        CfListbox(
            chats.map { chatItem(app, state, it, selected = it.id == current) },
            setOfNotNull(current),
            { ids -> ids.firstOrNull()?.let { app.navigator.open(it) } },
            label,
            menu = { id -> state.chats[id]?.let { chatMenu(state, it) }.orEmpty() },
            onMenuSelect = { id, item -> state.chats[id]?.let { app.runChatAction(it, item.id) } },
        )
    }
}

private fun describe(state: MessengerState, chat: Chat, message: Message?, selected: Boolean): String {
    val typing = state.typingNames(chat.id)
    return when {
        typing.isNotEmpty() -> if (chat.kind == ChatKind.Group) "${typing.joinToString()}: typing…" else "typing…"
        chat.draft.isNotEmpty() && !selected -> "Draft: ${chat.draft}"
        message != null -> summarizeInChat(chat, message)
        else -> "No messages"
    }
}

/** An icon next to the text of a chat. */
@Composable
private fun SmallIcon(icon: Int, label: String) = Icon(painterResource(icon), label, Modifier.size(CofobTheme.metrics.icon4))

private fun chatItem(app: App, state: MessengerState, chat: Chat, selected: Boolean): CfListboxItem<String> {
    val message = state.messages(chat.id).lastOrNull()
    val unread = state.unread(chat)
    return CfListboxItem(
        chat.id,
        chat.title,
        describe(state, chat, message, selected),
        meta = message?.let { formatTime(it.time) }.orEmpty(),
        metaIcon = message?.status?.takeIf { message.author == ME }?.let { { StatusIcon(it) } },
        leading = { ChatAvatar(app.messenger.files, chat) },
        trailing = {
            if (unread.mention) SmallIcon(R.drawable.ic_at_sign, "Mentions you")
            if (chat.muted) SmallIcon(R.drawable.ic_bell_off, "Muted")
            if (unread.count > 0 || chat.markedUnread) {
                val label = if (unread.count == 0) "New messages" else "${unread.count} new messages"
                CfBadge(
                    if (unread.count == 0) "•" else "${unread.count}",
                    // One digit makes a circle.
                    Modifier.widthIn(min = CofobTheme.metrics.space6).semantics { contentDescription = label },
                    if (chat.muted) CfTone.Neutral else CfTone.Accent,
                    CfBadgeVariant.Solid,
                    CfSize.Sm,
                )
            } else if (chat.pinned) {
                SmallIcon(R.drawable.ic_pin, "Pinned")
            }
        },
    )
}

@Composable
private fun StatusIcon(status: MessageStatus) = when (status) {
    MessageStatus.Sending -> AppIcon(R.drawable.ic_clock, "Sending")
    MessageStatus.Sent -> AppIcon(R.drawable.ic_check, "Sent")
    MessageStatus.Read -> AppIcon(R.drawable.ic_check_check, "Read")
    MessageStatus.Failed -> AppIcon(R.drawable.ic_circle_alert, "Not sent")
}
