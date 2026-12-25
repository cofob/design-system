package dev.cofob.examples.messenger.conversation

import android.content.ClipData
import android.os.Build
import androidx.compose.material3.Text
import androidx.compose.ui.platform.Clipboard
import androidx.compose.ui.platform.toClipEntry
import dev.cofob.design.CfMenuEntry
import dev.cofob.design.CfMenuGroup
import dev.cofob.design.CfMenuItem
import dev.cofob.design.CfMenuItemType
import dev.cofob.design.CfToastAction
import dev.cofob.design.CfTone
import dev.cofob.examples.messenger.App
import dev.cofob.examples.messenger.AppDialog
import dev.cofob.examples.messenger.AppIcon
import dev.cofob.examples.messenger.R
import dev.cofob.examples.messenger.countMessages
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.ME
import dev.cofob.examples.messenger.data.Message
import dev.cofob.examples.messenger.data.MessageStatus
import dev.cofob.examples.messenger.data.emojiLabel
import dev.cofob.examples.messenger.data.quickReactions
import dev.cofob.examples.messenger.linkTo
import dev.cofob.examples.messenger.summarize
import dev.cofob.examples.messenger.toPlainText
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

private const val REACTION = "react:"

val Message.canEdit: Boolean get() = author == ME && !event && forwardedFrom == null && content.text.isNotEmpty()

fun messageMenu(chat: Chat, message: Message): List<CfMenuEntry> {
    if (message.event) return emptyList()
    val reactions = quickReactions.map { emoji ->
        CfMenuItem(
            REACTION + emoji,
            emojiLabel(emoji),
            { Text(emoji) },
            type = CfMenuItemType.Checkbox,
            checked = ME in message.reactions[emoji].orEmpty(),
        )
    }
    return buildList {
        fun add(id: String, label: String, icon: Int, submenu: List<CfMenuItem> = emptyList()) =
            add(CfMenuItem(id, label, { AppIcon(icon) }, submenu = submenu))
        if (message.status == MessageStatus.Failed) add("retry", "Send again", R.drawable.ic_rotate_cw)
        if (chat.canWrite) add("reply", "Reply", R.drawable.ic_reply)
        add("react", "React", R.drawable.ic_smile, reactions + CfMenuItem("more", "More…"))
        add("copy", "Copy", R.drawable.ic_copy)
        add("link", "Copy link", R.drawable.ic_link_2)
        if (message.canEdit) add("edit", "Edit", R.drawable.ic_pencil)
        if (chat.canWrite) {
            val pinned = message.id in chat.pinnedMessages
            add("pin", if (pinned) "Unpin" else "Pin", if (pinned) R.drawable.ic_pin_off else R.drawable.ic_pin)
        }
        add("forward", "Forward", R.drawable.ic_forward)
        add("select", "Select", R.drawable.ic_circle_check)
        val delete = CfMenuItem("delete", "Delete", { AppIcon(R.drawable.ic_trash_2) }, destructive = true)
        add(CfMenuGroup("danger", items = listOf(delete)))
    }
}

/** The actions of the messages in one chat. */
class MessageActions(
    private val app: App,
    private val chat: String,
    private val clipboard: Clipboard,
    private val scope: CoroutineScope,
    private val onEdit: (String) -> Unit,
    private val onSelect: (String) -> Unit,
) {
    private val messenger = app.messenger

    private fun copy(text: String) {
        scope.launch {
            clipboard.setClipEntry(ClipData.newPlainText("Message", text).toClipEntry())
            // Newer versions of Android show it.
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) app.toasts.show("Copied", tone = CfTone.Success)
        }
    }

    fun copy(messages: List<Message>) =
        copy(messages.joinToString("\n\n") { message -> toPlainText(message.content.text).ifEmpty { summarize(message) } })

    fun remove(ids: Set<String>) {
        val restore = messenger.deleteMessages(chat, ids)
        val title = if (ids.size == 1) "Message deleted" else "${countMessages(ids.size)} deleted"
        app.toasts.show(title, action = CfToastAction("Undo", restore))
    }

    fun run(message: Message, action: String) {
        val id = message.id
        when (action) {
            "reply" -> messenger.updateChat(chat) { it.copy(replyTo = id) }
            "more" -> app.navigator.dialog = AppDialog.Reaction(chat, id)
            "copy" -> copy(listOf(message))
            "link" -> copy(linkTo(chat, id).toString())
            "edit" -> onEdit(id)
            "pin" -> messenger.togglePin(chat, id)
            "forward" -> app.navigator.dialog = AppDialog.Forward(chat, setOf(id))
            "select" -> onSelect(id)
            "retry" -> messenger.retry(chat, id)
            "delete" -> remove(setOf(id))
            else -> if (action.startsWith(REACTION)) messenger.toggleReaction(chat, id, action.removePrefix(REACTION))
        }
    }
}
