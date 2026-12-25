package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.isMetaPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.key.utf16CodePoint

/**
 * Moves the focus in a menu: the arrow keys, Home, End, and the first letters of an entry. The menu of Material has only
 * the arrow keys, and they stop at the ends.
 */
internal class MenuKeys {
    var labels: List<String> = emptyList()
    var enabled: List<Boolean> = emptyList()
    private val requesters = mutableMapOf<Int, FocusRequester>()
    var focused: Int = -1
        private set
    private var typed = ""
    private var typedAt = 0L

    fun Modifier.entry(index: Int): Modifier =
        focusRequester(requesters.getOrPut(index) { FocusRequester() }).onFocusChanged {
            if (it.hasFocus) focused = index else if (focused == index) focused = -1
        }

    val menu: Modifier = Modifier.onPreviewKeyEvent { it.type == KeyEventType.KeyDown && onKey(it) }

    private fun onKey(event: KeyEvent): Boolean {
        if (event.isCtrlPressed || event.isAltPressed || event.isMetaPressed) return false
        val order = labels.indices.filter { enabled[it] }
        val target = when (event.key) {
            Key.MoveHome -> order.firstOrNull()
            Key.MoveEnd -> order.lastOrNull()
            Key.DirectionDown -> order.firstOrNull { it > focused } ?: order.firstOrNull()
            Key.DirectionUp -> order.lastOrNull { it < focused } ?: order.lastOrNull()
            else -> find(event, order)
        } ?: return false
        focus(target)
        return true
    }

    fun focus(index: Int) {
        requesters[index]?.requestFocus()
    }

    /** The same letter again goes to the next entry with it. */
    private fun find(event: KeyEvent, order: List<Int>): Int? {
        val time = event.nativeKeyEvent.eventTime
        if (time - typedAt > RESET_MILLIS) typed = ""
        val character = event.utf16CodePoint.toChar()
        // Without a text before it, the space selects the entry.
        if (character.isISOControl() || character == ' ' && typed.isEmpty()) return null
        typed += character
        typedAt = time
        val same = typed.all { it.equals(typed[0], ignoreCase = true) }
        val text = if (same) typed.take(1) else typed
        // A longer text can still be the start of the current entry.
        val (after, before) = order.partition { if (same) it > focused else it >= focused }
        return (after + before).firstOrNull { labels[it].startsWith(text, ignoreCase = true) }
    }

    private companion object {
        const val RESET_MILLIS = 500
    }
}

@Composable
internal fun rememberMenuKeys(labels: List<String>, enabled: List<Boolean>): MenuKeys {
    val keys = remember { MenuKeys() }
    SideEffect {
        keys.labels = labels
        keys.enabled = enabled
    }
    return keys
}
