package dev.cofob.examples.messenger

import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSerializable
import androidx.compose.runtime.setValue
import androidx.compose.ui.focus.FocusRequester
import androidx.core.net.toUri
import androidx.navigation3.runtime.NavBackStack
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.rememberNavBackStack
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.nullable

@Serializable
data object ChatListKey : NavKey

@Serializable
data class ChatKey(val id: String) : NavKey

/** Dialogs that several parts of the app open. */
@Serializable
sealed interface AppDialog {
    @Serializable
    data class Forward(val chat: String, val messages: Set<String>) : AppDialog

    @Serializable
    data class Reaction(val chat: String, val message: String) : AppDialog

    @Serializable
    data class NewPoll(val chat: String) : AppDialog

    @Serializable
    data class SendPlace(val chat: String) : AppDialog

    @Serializable
    data class SendContact(val chat: String) : AppDialog

    @Serializable
    data class AddMembers(val chat: String) : AppDialog

    @Serializable
    data class ShowSticker(val id: String) : AppDialog

    @Serializable
    data object NewChat : AppDialog

    @Serializable
    data object NewGroup : AppDialog

    @Serializable
    data object Settings : AppDialog
}

/** A message that the thread shows. Each object shows it once, so the same message can be shown again. */
class Target(val chat: String, val message: String)

/** What is open. [backStack] starts with the list of chats. */
class Navigator(val backStack: NavBackStack<NavKey>, dialog: MutableState<AppDialog?>) {
    var dialog by dialog
    var target by mutableStateOf<Target?>(null)

    /** The search field of the list. */
    val search = FocusRequester()

    val chat: String? get() = (backStack.last() as? ChatKey)?.id

    /** Opens a chat in place of the others, and shows [message]. */
    fun open(chat: String, message: String? = null) {
        if (chat != this.chat || backStack.size != 2) {
            if (backStack.size == 1) backStack.add(ChatKey(chat)) else backStack[1] = ChatKey(chat)
            while (backStack.size > 2) backStack.removeAt(backStack.lastIndex)
        }
        target = message?.let { Target(chat, it) }
    }

    /** Opens a chat from another one, so the back gesture returns to it. */
    fun follow(chat: String) {
        if (chat != this.chat) backStack.add(ChatKey(chat))
    }

    fun back() {
        if (backStack.size > 1) backStack.removeAt(backStack.lastIndex)
    }

    /** Goes to the list of chats, not to the chat before this one. */
    fun close() {
        while (backStack.size > 1) back()
    }

    /** Closes a chat that does not exist now. */
    fun remove(chat: String) {
        backStack.removeAll { it == ChatKey(chat) }
    }
}

private const val SCHEME = "cofob-messenger"

fun linkTo(chat: String, message: String? = null): Uri = "$SCHEME://chat/$chat${message?.let { "/$it" }.orEmpty()}".toUri()

/** The chat and the message of a link. */
fun parseLink(link: Uri?): Pair<String, String?>? {
    if (link?.scheme != SCHEME) return null
    val path = link.pathSegments
    return path.firstOrNull()?.let { it to path.getOrNull(1) }
}

@Composable
fun rememberNavigator(): Navigator {
    val backStack = rememberNavBackStack(ChatListKey)
    val dialog = rememberSerializable(stateSerializer = AppDialog.serializer().nullable) { mutableStateOf(null) }
    return remember(backStack, dialog) { Navigator(backStack, dialog) }
}
