package dev.cofob.examples.admin

import android.annotation.SuppressLint
import android.graphics.Color
import android.os.Bundle
import android.view.KeyEvent
import android.view.KeyboardShortcutGroup
import android.view.KeyboardShortcutInfo
import android.view.Menu
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfStyle
import dev.cofob.design.CofobTheme
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.shell.Shell
import java.time.ZoneId
import java.util.Locale

class MainActivity : ComponentActivity() {
    /** The user interface sets them. True if they used the key. */
    var onShortcut: (KeyEvent) -> Boolean = { false }
    var onSingleKey: (KeyEvent) -> Boolean = { false }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val store = (application as AdminApp).store
        setContent {
            val settings = store.settings
            SystemBars(settings.colorMode)
            val format = remember(settings.locale, settings.timeZone) {
                Format(Locale.forLanguageTag(settings.locale), ZoneId.of(settings.timeZone))
            }
            CompositionLocalProvider(LocalFormat provides format) {
                CofobTheme(if (settings.systemStyle) CfStyle.System else CfStyle.Cofob, settings.colorMode, settings.density) {
                    Shell(store, this)
                }
            }
        }
    }

    @Composable
    private fun SystemBars(mode: CfColorMode) {
        val dark = if (mode == CfColorMode.System) isSystemInDarkTheme() else mode == CfColorMode.Dark
        LaunchedEffect(dark) {
            val bars = SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT) { dark }
            enableEdgeToEdge(bars, bars)
        }
    }

    // The function is public in Activity. The check of ComponentActivity is wrong.
    @SuppressLint("RestrictedApi")
    override fun dispatchKeyEvent(event: KeyEvent): Boolean = onShortcut(event) || super.dispatchKeyEvent(event) || onSingleKey(event)

    /** The list that the system shows after Meta and /. It has no shortcuts of two keys. */
    override fun onProvideKeyboardShortcuts(data: MutableList<KeyboardShortcutGroup>, menu: Menu?, deviceId: Int) {
        super.onProvideKeyboardShortcuts(data, menu, deviceId)
        val items = listOf(
            KeyboardShortcutInfo(commandsShortcut.label, commandsShortcut.key, commandsShortcut.modifiers),
            KeyboardShortcutInfo("Show the keyboard shortcuts", '?', 0),
            KeyboardShortcutInfo("Go to the search field of the page", '/', 0),
        )
        data += KeyboardShortcutGroup(getString(R.string.app_name), items)
    }
}
