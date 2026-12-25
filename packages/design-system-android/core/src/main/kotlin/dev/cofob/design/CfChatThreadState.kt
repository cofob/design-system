package dev.cofob.design

import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.unit.dp
import kotlin.math.abs
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.drop

/** Position of a [CfChatThread]. */
@Stable
public class CfChatThreadState internal constructor(internal val list: LazyListState, opened: Boolean) {
    private var messages: List<CfChatMessage> = emptyList()

    /** False until the thread shows its first position, so that nobody sees the jump. */
    internal var opened: Boolean by mutableStateOf(opened)
        private set

    /** The message that [showMessage] marks for a moment. */
    internal var shown: String? by mutableStateOf(null)
        private set

    /** New messages below the view. */
    internal var unseen: Set<String> by mutableStateOf(emptySet())
        private set

    /** The new messages for screen readers. */
    internal var announcement: String by mutableStateOf("")
        private set

    /** Later messages are not in the list yet. */
    private var paging by mutableStateOf(false)

    /** Pixels that still count as the end. */
    private var tolerance = 0

    /** The person wants the end, and the last messages come now. */
    private var jumping = false

    /** The reader sees the end of the conversation. */
    public val atEnd: Boolean by derivedStateOf { !paging && endDistance() <= tolerance }

    internal val farFromEnd: Boolean by derivedStateOf { paging || endDistance() > list.layoutInfo.viewportSize.height / 2 }

    /** Pixels below the view. Rows further away count as a large number. */
    private fun endDistance(): Int {
        val visible = list.layoutInfo.visibleItemsInfo
        val first = visible.firstOrNull() ?: return 0
        if (first.index == 0) return -first.offset
        // Only the last message is close to the end.
        return if (first.index == 1) -first.offset else Int.MAX_VALUE
    }

    /** Goes to the end. */
    public suspend fun scrollToEnd() {
        list.scrollToItem(0)
    }

    /**
     * Goes to a message and marks it for a moment.
     *
     * @return false if the thread does not have the message.
     */
    public suspend fun showMessage(id: String): Boolean {
        val index = messages.indexOfLast { it.id == id }
        if (index < 0) return false
        reveal(index) { free -> free / 2 }
        try {
            shown = id
            delay(2000)
        } finally {
            if (shown == id) shown = null
        }
        return true
    }

    internal suspend fun showFirstUnseen() {
        val index = messages.indexOfFirst { it.id in unseen }
        if (index >= 0) reveal(index) { 0 }
    }

    internal suspend fun jumpToEnd() {
        if (paging) jumping = true else scrollToEnd()
    }

    /** Scrolls to a message. [top] gets the free height and gives the space above the message. */
    private suspend fun reveal(index: Int, top: (free: Int) -> Int) {
        val item = messages.lastIndex - index + 1
        list.scrollToItem(item)
        val info = list.layoutInfo
        val height = info.visibleItemsInfo.find { it.index == item }?.size ?: return
        val free = info.viewportSize.height - info.beforeContentPadding - info.afterContentPadding - height
        // The list starts at the bottom, so a negative offset moves the message up.
        if (free > 0) list.scrollToItem(item, top(free) - free)
    }

    @Composable
    internal fun Update(messages: List<CfChatMessage>, unreadFrom: String?, paging: Boolean) {
        tolerance = with(LocalDensity.current) { 16.dp.roundToPx() }
        LaunchedEffect(this, opened, messages.isEmpty()) {
            val current = this@CfChatThreadState.messages
            if (opened || current.isEmpty()) return@LaunchedEffect
            val index = current.indexOfFirst { it.id == unreadFrom }
            if (index >= 0) reveal(index) { free -> free / 4 }
            opened = true
        }
        LaunchedEffect(this) {
            snapshotFlow { if (atEnd) null else list.layoutInfo.visibleItemsInfo.map { it.key } }.collect { visible ->
                if (unseen.isNotEmpty()) unseen = if (visible == null) emptySet() else unseen - visible.filterIsInstance<String>().toSet()
            }
        }
        SideEffect {
            if (messages !== this.messages) {
                val before = this.messages
                this.messages = messages
                if (before.isNotEmpty()) receive(before, messages)
            }
            this.paging = paging
        }
    }

    /** Runs before the layout, while the list still has the position in the old messages. */
    private fun receive(before: List<CfChatMessage>, messages: List<CfChatMessage>) {
        if (jumping) {
            jumping = false
            list.requestScrollToItem(0)
            return
        }
        val known = before.mapTo(HashSet(before.size)) { it.id }
        val lastKnown = messages.indexOfLast { it.id in known }
        if (lastKnown < 0) {
            // Another conversation.
            unseen = emptySet()
            opened = false
            list.requestScrollToItem(0)
            return
        }
        // A row that replaces a removed row, such as a sent message with its final ID, is not a new message.
        val replaced = before.lastIndex - before.indexOfLast { it.id == messages[lastKnown].id }
        val added = messages.drop(lastKnown + 1 + replaced)
        val received = added.filter { !it.own && it.variant != CfChatMessageVariant.Event }
        when {
            // The list would stay at its end item, but the reader has not seen the next messages.
            paging -> if (list.firstVisibleItemIndex == 0 && added.isNotEmpty()) {
                list.requestScrollToItem(messages.lastIndex - lastKnown + 1)
            }

            atEnd || added.any { it.own } -> if (messages.lastIndex != lastKnown) list.requestScrollToItem(0)

            else -> {
                unseen += added.map { it.id }
                // The list finds a message again only if its index did not change much.
                val anchor = before.getOrNull(before.lastIndex - list.firstVisibleItemIndex + 1)
                val index = messages.indexOfLast { it.id == anchor?.id }
                val item = messages.lastIndex - index + 1
                if (index >= 0 && abs(item - list.firstVisibleItemIndex) > 50) {
                    list.requestScrollToItem(item, list.firstVisibleItemScrollOffset)
                }
            }
        }
        if (!paging && received.isNotEmpty()) announcement = received.joinToString("\n") { "${it.author}: ${it.text}" }
    }

    /** Asks for more messages one view before the reader comes to the last one. */
    @Composable
    internal fun Load(messages: List<CfChatMessage>, onLoadOlder: (() -> Unit)?, onLoadNewer: (() -> Unit)?) {
        val older by rememberUpdatedState(onLoadOlder)
        val newer by rememberUpdatedState(onLoadNewer)
        LaunchedEffect(this, messages.firstOrNull()?.id, onLoadOlder != null) {
            snapshotFlow {
                val visible = list.layoutInfo.visibleItemsInfo
                visible.isNotEmpty() && visible.last().index + visible.size >= list.layoutInfo.totalItemsCount
            }.collect { near -> if (near && opened) older?.invoke() }
        }
        LaunchedEffect(this, messages.lastOrNull()?.id, onLoadNewer != null) {
            snapshotFlow {
                val visible = list.layoutInfo.visibleItemsInfo
                visible.isNotEmpty() && visible.first().index <= visible.size
            }.collect { near -> if (near && opened) newer?.invoke() }
        }
    }

    internal companion object {
        /** Key of the item below the last message. */
        const val END = "\u0000end"

        val Saver: Saver<CfChatThreadState, Any> = listSaver(
            { listOf(it.list.firstVisibleItemIndex, it.list.firstVisibleItemScrollOffset) },
            { CfChatThreadState(LazyListState(it[0], it[1]), opened = true) },
        )
    }
}

@Composable
public fun rememberCfChatThreadState(): CfChatThreadState =
    rememberSaveable(saver = CfChatThreadState.Saver) { CfChatThreadState(LazyListState(), opened = false) }
