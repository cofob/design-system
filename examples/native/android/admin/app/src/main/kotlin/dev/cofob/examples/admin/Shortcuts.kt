package dev.cofob.examples.admin

import android.view.KeyEvent
import androidx.navigation3.runtime.NavKey

/** @property keys names for the list. With two keys, people press them one after the other. */
class Shortcut(val label: String, val keys: List<String>, val page: NavKey? = null, val key: Int = 0, val modifiers: Int = 0) {
    fun matches(event: KeyEvent): Boolean = event.keyCode == key && event.hasModifiers(modifiers)
}

val commandsShortcut = Shortcut("Open the command palette", listOf("Ctrl", "K"), key = KeyEvent.KEYCODE_K, modifiers = KeyEvent.META_CTRL_ON)
val generalShortcuts = listOf(
    commandsShortcut,
    Shortcut("Show the keyboard shortcuts", listOf("?")),
    Shortcut("Go to the search field of the page", listOf("/")),
)
val pageShortcuts = listOf(
    Shortcut("Overview", listOf("G", "O"), OverviewKey, KeyEvent.KEYCODE_O),
    Shortcut("Services", listOf("G", "S"), ServicesKey(), KeyEvent.KEYCODE_S),
    Shortcut("Backups", listOf("G", "B"), BackupsKey(), KeyEvent.KEYCODE_B),
    Shortcut("Members", listOf("G", "M"), MembersKey(), KeyEvent.KEYCODE_M),
    Shortcut("Account", listOf("G", "A"), AccountKey, KeyEvent.KEYCODE_A),
)

/** Time between the two keys of a shortcut. */
private const val SEQUENCE_MILLIS = 1000

/** Finds shortcuts without Ctrl. The views get the keys first, so a text field keeps its letters. */
class SingleKeys(private val onPage: (NavKey) -> Unit, private val onHelp: () -> Unit, private val onSearch: () -> Boolean) {
    private var goAt = -1L

    fun handle(event: KeyEvent): Boolean {
        if (event.action != KeyEvent.ACTION_DOWN || KeyEvent.isModifierKey(event.keyCode)) return false
        val follows = goAt >= 0 && event.eventTime - goAt <= SEQUENCE_MILLIS
        goAt = -1
        if (event.unicodeChar == '?'.code) return true.also { onHelp() }
        if (event.unicodeChar == '/'.code) return onSearch()
        if (!event.hasNoModifiers()) return false
        val page = pageShortcuts.find { follows && it.matches(event) }?.page
        if (page != null) return true.also { onPage(page) }
        if (event.keyCode == KeyEvent.KEYCODE_G) goAt = event.eventTime
        return event.keyCode == KeyEvent.KEYCODE_G
    }
}
