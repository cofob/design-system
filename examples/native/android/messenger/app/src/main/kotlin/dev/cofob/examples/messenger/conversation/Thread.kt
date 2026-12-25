package dev.cofob.examples.messenger.conversation

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.painter.Painter
import dev.cofob.design.CfChatAuthors
import dev.cofob.design.CfChatMessage
import dev.cofob.design.CfChatMessageStatus
import dev.cofob.design.CfChatMessageVariant
import dev.cofob.design.CfChatThread
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CofobTheme
import dev.cofob.design.rememberCfChatThreadState
import dev.cofob.examples.messenger.App
import dev.cofob.examples.messenger.authorName
import dev.cofob.examples.messenger.clock
import dev.cofob.examples.messenger.data.CHANNEL
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.ChatKind
import dev.cofob.examples.messenger.data.ME
import dev.cofob.examples.messenger.data.Message
import dev.cofob.examples.messenger.data.MessageStatus
import dev.cofob.examples.messenger.dateLabels
import dev.cofob.examples.messenger.locale
import dev.cofob.examples.messenger.rememberPicture
import dev.cofob.examples.messenger.summarize
import java.time.Instant

private val statuses = mapOf(
    MessageStatus.Sending to CfChatMessageStatus.Sending,
    MessageStatus.Sent to CfChatMessageStatus.Sent,
    MessageStatus.Read to CfChatMessageStatus.Read,
    MessageStatus.Failed to CfChatMessageStatus.Failed,
)

/** Makes the messages for the thread. It keeps those that did not change, so a new message is fast in a long chat. */
private class ThreadMessages(private val app: App) {
    private class Known(val chat: Chat, val message: Message, val original: Message?, val status: Boolean, val avatar: Painter?, val result: CfChatMessage)

    private var known = emptyMap<String, Known>()

    fun convert(chat: Chat, messages: List<Message>, avatar: Painter?): List<CfChatMessage> {
        val byId = messages.associateBy { it.id }
        val lastOwn = messages.lastOrNull { it.author == ME && !it.event }
        known = messages.associate { message ->
            val status = message === lastOwn || message.status == MessageStatus.Sending || message.status == MessageStatus.Failed
            val original = byId[message.replyTo]
            val old = known[message.id]
            val same = old != null && old.message === message && old.original === original && old.status == status &&
                old.avatar === avatar && old.chat.title == chat.title
            message.id to if (same) old else Known(chat, message, original, status, avatar, convert(chat, message, original, status, avatar))
        }
        return messages.map { known.getValue(it.id).result }
    }

    private fun convert(chat: Chat, message: Message, original: Message?, status: Boolean, avatar: Painter?): CfChatMessage {
        val author = authorName(chat, message)
        val time = Instant.ofEpochMilli(message.time)
        if (message.event) return CfChatMessage(message.id, author, message.content.text, time, variant = CfChatMessageVariant.Event)
        return CfChatMessage(
            id = message.id,
            author = author,
            time = time,
            own = message.author == ME,
            status = message.status?.takeIf { status }?.let(statuses::getValue),
            variant = if (message.isPlain) CfChatMessageVariant.Plain else CfChatMessageVariant.Bubble,
            edited = message.edited,
            avatar = avatar.takeIf { message.author == CHANNEL },
            summary = summarize(message),
        ) { MessageBody(app, chat, message, original) }
    }
}

/**
 * @param unreadFrom first new message when the chat was opened.
 * @param selected IDs of the selected messages, or null.
 */
@Composable
fun Thread(
    app: App,
    chat: Chat,
    messages: List<Message>,
    typing: List<String>,
    unreadFrom: String?,
    selected: Set<String>?,
    onSelectedChange: (Set<String>) -> Unit,
    actions: MessageActions,
    modifier: Modifier = Modifier,
) {
    if (messages.isEmpty()) {
        CfEmptyState("No messages", modifier.padding(CofobTheme.metrics.space3))
        return
    }
    val avatar = rememberPicture(app.messenger.files, chat.image.takeIf { chat.kind == ChatKind.Channel })
    val converter = remember(app) { ThreadMessages(app) }
    val shown = remember(chat, messages, avatar) { converter.convert(chat, messages, avatar) }
    val thread = rememberCfChatThreadState()
    val target = app.navigator.target
    LaunchedEffect(target) {
        if (target?.chat != chat.id) return@LaunchedEffect
        thread.showMessage(target.message)
        app.navigator.target = null
    }
    CfChatThread(
        shown,
        modifier.fillMaxSize(),
        thread,
        label = "Messages in ${chat.title}",
        authors = if (chat.kind == ChatKind.Group) CfChatAuthors.Others else CfChatAuthors.None,
        unreadFrom = unreadFrom,
        selected = selected,
        onSelectedChange = onSelectedChange,
        focusableMessages = true,
        // The button that goes to the end.
        onJumpToEnd = {},
        timeZone = clock.zone,
        locale = locale,
        dateLabels = dateLabels(),
        typing = typing,
        onRetry = { app.messenger.retry(chat.id, it.id) },
        fullHeight = true,
        menu = if (selected == null) ({ shown -> messages.find { it.id == shown.id }?.let { messageMenu(chat, it) }.orEmpty() }) else null,
        onMenuSelect = { shown, item -> messages.find { it.id == shown.id }?.let { actions.run(it, item.id) } },
    )
}
