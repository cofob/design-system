package dev.cofob.examples.messenger

import android.view.KeyEvent

/**
 * @property keys names for the settings.
 * @property key code of a shortcut that works everywhere in the app.
 */
class Shortcut(val label: String, val keys: List<String>, val key: Int? = null, val modifiers: Int = 0) {
    fun matches(event: KeyEvent): Boolean = event.keyCode == key && event.hasModifiers(modifiers)
}

val searchShortcut = Shortcut("Search", listOf("Ctrl", "K"), KeyEvent.KEYCODE_K, KeyEvent.META_CTRL_ON)
val nextChatShortcut = Shortcut("Next chat", listOf("Alt", "↓"), KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.META_ALT_ON)
val previousChatShortcut = Shortcut("Previous chat", listOf("Alt", "↑"), KeyEvent.KEYCODE_DPAD_UP, KeyEvent.META_ALT_ON)

val shortcuts = listOf(
    searchShortcut,
    nextChatShortcut,
    previousChatShortcut,
    Shortcut("Edit your last message, if the field is empty", listOf("↑")),
    Shortcut("Cancel a reply, a change, or a selection", listOf("Esc")),
)
