package dev.cofob.examples.messenger

import android.view.KeyEvent
import androidx.activity.compose.BackHandler
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.unit.dp
import androidx.core.util.Consumer
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.ui.NavDisplay
import dev.cofob.design.CfDrawer
import dev.cofob.design.CfDrawerSide
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfPaneSize
import dev.cofob.design.CfSplitter
import dev.cofob.design.CfSplitterPane
import dev.cofob.design.CfToastHost
import dev.cofob.design.CfToastState
import dev.cofob.design.CofobTheme
import dev.cofob.design.rememberCfSplitterState
import dev.cofob.design.rememberCfToastState
import dev.cofob.examples.messenger.chats.ChatList
import dev.cofob.examples.messenger.conversation.Conversation
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.MessengerState
import dev.cofob.examples.messenger.data.people
import dev.cofob.examples.messenger.dialogs.Dialogs
import dev.cofob.examples.messenger.info.InfoContent
import dev.cofob.examples.messenger.info.InfoPanel
import dev.cofob.examples.messenger.store.Messenger
import dev.cofob.examples.messenger.store.sortedChats

/** What each part of the app needs. */
class App(val messenger: Messenger, val navigator: Navigator, val toasts: CfToastState, val notifications: Notifications) {
    /** Opens the chat with a person from another chat. */
    fun openPerson(id: String) = navigator.follow(messenger.chatWith(id))
}

/** One column on a phone, two on a tablet, and three in a wide window. */
@Composable
fun MessengerScreen(
    messenger: Messenger,
    state: MessengerState,
    notifications: Notifications,
    activity: MainActivity,
    firstLink: Pair<String, String?>?,
) {
    val navigator = rememberNavigator()
    val toasts = rememberCfToastState()
    val app = remember(messenger, navigator, toasts) { App(messenger, navigator, toasts, notifications) }
    val width = LocalWindowInfo.current.containerDpSize.width
    val columns = if (width >= 1200.dp) 3 else if (width >= 720.dp) 2 else 1
    val current = navigator.chat ?: state.lastChat.takeIf { columns > 1 }

    Links(app, activity, firstLink)
    Shortcuts(app, activity, state, current, hasList = columns > 1 || navigator.chat == null)
    LaunchedEffect(navigator.chat) { navigator.chat?.let(messenger::rememberChat) }

    Box(Modifier.fillMaxSize().background(CofobTheme.colors.surface).safeDrawingPadding()) {
        if (columns == 1) OneColumn(app, state) else Columns(app, state, current?.let { state.chats[it] }, wide = columns == 3)
        CfToastHost(toasts, Modifier.align(Alignment.BottomCenter))
    }
    Dialogs(app, state)
}

@Composable
private fun OneColumn(app: App, state: MessengerState) {
    var infoOpen by rememberSaveable { mutableStateOf(false) }
    NavDisplay(
        backStack = app.navigator.backStack,
        onBack = app.navigator::back,
        transitionSpec = { slideInHorizontally { it } togetherWith slideOutHorizontally { -it / 4 } },
        popTransitionSpec = { slideInHorizontally { -it / 4 } togetherWith slideOutHorizontally { it } },
        predictivePopTransitionSpec = { slideInHorizontally { -it / 4 } togetherWith slideOutHorizontally { it } },
        entryProvider = entryProvider {
            entry<ChatListKey> { ChatList(app, state, current = null) }
            entry<ChatKey> { (id) ->
                val chat = state.chats[id]
                if (chat == null) {
                    CfEmptyState("No chat is open", Modifier.padding(CofobTheme.metrics.space3))
                } else {
                    Conversation(app, state, chat, back = true, infoOpen = infoOpen, onInfo = { infoOpen = !infoOpen })
                    if (infoOpen) InfoDrawer(app, state, chat, CfDrawerSide.Bottom) { infoOpen = false }
                }
            }
        },
    )
}

@Composable
private fun InfoDrawer(app: App, state: MessengerState, chat: Chat, side: CfDrawerSide, onClose: () -> Unit) {
    // A chat that opens from the information closes it.
    LaunchedEffect(app.navigator.chat) { if ((app.navigator.chat ?: chat.id) != chat.id) onClose() }
    CfDrawer(onClose, "Information", side = side) { InfoContent(app, state, chat) }
}

@Composable
private fun Columns(app: App, state: MessengerState, chat: Chat?, wide: Boolean) {
    val sizes = rememberCfSplitterState()
    var infoColumn by rememberSaveable { mutableStateOf(true) }
    var infoDrawer by rememberSaveable { mutableStateOf(false) }
    // The back gesture returns to the chat with the link. The list is always visible.
    BackHandler(app.navigator.backStack.size > 2, app.navigator::back)
    val panes = listOfNotNull(
        CfSplitterPane("list", "Width of the list", CfPaneSize.Fixed(384.dp), CfPaneSize.Fixed(256.dp), CfPaneSize.Fixed(512.dp)) {
            ChatList(app, state, current = chat?.id)
        },
        CfSplitterPane("chat", min = CfPaneSize.Fixed(320.dp)) {
            if (chat == null) {
                CfEmptyState("No chat is open", Modifier.padding(CofobTheme.metrics.space3))
            } else {
                key(chat.id) {
                    Conversation(
                        app,
                        state,
                        chat,
                        back = false,
                        infoOpen = if (wide) infoColumn else infoDrawer,
                        onInfo = { if (wide) infoColumn = !infoColumn else infoDrawer = !infoDrawer },
                    )
                }
            }
        },
        if (wide && infoColumn && chat != null) {
            CfSplitterPane("info", "Width of the information", CfPaneSize.Fixed(352.dp), CfPaneSize.Fixed(256.dp), CfPaneSize.Fixed(512.dp)) {
                key(chat.id) { InfoPanel(app, state, chat, onClose = { infoColumn = false }) }
            }
        } else {
            null
        },
    )
    CfSplitter(panes, Modifier.fillMaxSize(), sizes)
    if (!wide && infoDrawer && chat != null) InfoDrawer(app, state, chat, CfDrawerSide.End) { infoDrawer = false }
}

/** Opens the chat of a notification or of a copied link. */
@Composable
private fun Links(app: App, activity: MainActivity, firstLink: Pair<String, String?>?) {
    fun open(link: Pair<String, String?>?) {
        val (id, message) = link ?: return
        val chat = if (app.messenger.chat(id) == null && id in people) app.messenger.chatWith(id) else id
        app.navigator.dialog = null
        app.navigator.open(chat, message)
    }
    var opened by rememberSaveable { mutableStateOf(false) }
    LaunchedEffect(app) {
        if (!opened) open(firstLink)
        opened = true
    }
    DisposableEffect(app) {
        val listener = Consumer<android.content.Intent> { open(parseLink(it.data)) }
        activity.addOnNewIntentListener(listener)
        onDispose { activity.removeOnNewIntentListener(listener) }
    }
}

@Composable
private fun Shortcuts(app: App, activity: MainActivity, state: MessengerState, current: String?, hasList: Boolean) {
    fun move(step: Int) {
        val chats = state.sortedChats().filter { !it.archived }
        chats.getOrNull(chats.indexOfFirst { it.id == current } + step)?.let { app.navigator.open(it.id) }
    }
    val onKey by rememberUpdatedState<(KeyEvent) -> Boolean> { event ->
        val action: (() -> Unit)? = when {
            searchShortcut.matches(event) && hasList -> ({ app.navigator.search.requestFocus() })
            nextChatShortcut.matches(event) -> ({ move(1) })
            previousChatShortcut.matches(event) -> ({ move(-1) })
            else -> null
        }
        if (event.action == KeyEvent.ACTION_DOWN) action?.invoke()
        action != null
    }
    DisposableEffect(activity) {
        activity.onShortcut = { onKey(it) }
        onDispose { activity.onShortcut = { false } }
    }
}
