package dev.cofob.examples.messenger.chats

import dev.cofob.design.CfMenuEntry
import dev.cofob.design.CfMenuGroup
import dev.cofob.design.CfMenuItem
import dev.cofob.design.CfMenuItemType
import dev.cofob.design.CfToastAction
import dev.cofob.examples.messenger.App
import dev.cofob.examples.messenger.AppIcon
import dev.cofob.examples.messenger.R
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.ChatKind
import dev.cofob.examples.messenger.data.MessengerState
import dev.cofob.examples.messenger.store.isUnread

private const val FOLDER = "folder:"

/** The menu of a chat in the list and in the bar of the conversation. */
fun chatMenu(state: MessengerState, chat: Chat): List<CfMenuEntry> = buildList {
    val (pin, pinIcon) = if (chat.pinned) "Unpin" to R.drawable.ic_pin_off else "Pin" to R.drawable.ic_pin
    add(CfMenuItem("pin", pin, { AppIcon(pinIcon) }))
    if (state.isUnread(chat)) {
        add(CfMenuItem("read", "Mark as read", { AppIcon(R.drawable.ic_mail_open) }))
    } else {
        add(CfMenuItem("unread", "Mark as unread", { AppIcon(R.drawable.ic_mail) }))
    }
    val (mute, muteIcon) = if (chat.muted) "Unmute" to R.drawable.ic_bell else "Mute" to R.drawable.ic_bell_off
    add(CfMenuItem("mute", mute, { AppIcon(muteIcon) }))
    add(CfMenuItem("archive", if (chat.archived) "Move out of archive" else "Archive", { AppIcon(R.drawable.ic_archive) }))
    val folders = state.folders.map {
        CfMenuItem(FOLDER + it.id, it.name, type = CfMenuItemType.Checkbox, checked = chat.id in it.chats, keepOpen = true)
    }
    add(CfMenuItem("folders", "Folders", { AppIcon(R.drawable.ic_folder_closed) }, enabled = folders.isNotEmpty(), submenu = folders))
    if (chat.kind != ChatKind.Saved) {
        val delete = CfMenuItem("delete", "Delete", { AppIcon(R.drawable.ic_trash_2) }, destructive = true)
        add(CfMenuGroup("danger", items = listOf(delete)))
    }
}

fun App.runChatAction(chat: Chat, action: String) {
    when {
        action == "pin" -> messenger.updateChat(chat.id) { it.copy(pinned = !chat.pinned) }

        action == "read" -> messenger.markRead(chat.id)

        action == "unread" -> messenger.updateChat(chat.id) { it.copy(markedUnread = true) }

        action == "mute" -> messenger.updateChat(chat.id) { it.copy(muted = !chat.muted) }

        action == "archive" -> {
            messenger.updateChat(chat.id) { it.copy(archived = !chat.archived, pinned = false) }
            val undo = CfToastAction("Undo") { messenger.updateChat(chat.id) { it.copy(archived = chat.archived, pinned = chat.pinned) } }
            toasts.show(if (chat.archived) "Moved out of archive" else "Archived", action = undo)
        }

        action == "delete" -> {
            navigator.remove(chat.id)
            val restore = messenger.deleteChat(chat.id)
            toasts.show("${chat.title} deleted", action = CfToastAction("Undo", restore))
        }

        action.startsWith(FOLDER) -> messenger.toggleFolder(action.removePrefix(FOLDER), chat.id)
    }
}
