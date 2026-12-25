package dev.cofob.examples.messenger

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
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfStyle
import dev.cofob.design.CofobTheme
import dev.cofob.design.stickers.CfAnimatedStickers
import dev.cofob.examples.messenger.data.Settings
import dev.cofob.examples.messenger.store.Messenger

class MainActivity : ComponentActivity() {
    private val app get() = application as MessengerApp

    /** The user interface sets it. True if it used the key. */
    var onShortcut: (KeyEvent) -> Boolean = { false }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val firstLink = if (savedInstanceState == null) parseLink(intent.data) else null
        setContent {
            // The window stays empty until the messages are there.
            val messenger by produceState<Messenger?>(null) { value = app.messenger.await() }
            messenger?.let { Content(it, firstLink) }
        }
    }

    @Composable
    private fun Content(messenger: Messenger, firstLink: Pair<String, String?>?) {
        val state by messenger.state.collectAsStateWithLifecycle()
        val settings = state.settings
        SystemBars(settings)
        LaunchedEffect(settings.animations) { CfAnimatedStickers.enabled = settings.animations }
        CofobTheme(if (settings.systemStyle) CfStyle.System else CfStyle.Cofob, settings.colorMode, settings.density) {
            MessengerScreen(messenger, state, app.notifications, this, firstLink)
        }
    }

    @Composable
    private fun SystemBars(settings: Settings) {
        val dark = if (settings.colorMode == CfColorMode.System) isSystemInDarkTheme() else settings.colorMode == CfColorMode.Dark
        LaunchedEffect(dark) {
            val bars = SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT) { dark }
            enableEdgeToEdge(bars, bars)
        }
    }

    override fun onStart() {
        super.onStart()
        app.notifications.visible = true
    }

    override fun onStop() {
        super.onStop()
        app.notifications.visible = false
        app.save()
    }

    // The function is public in Activity. The check of ComponentActivity is wrong.
    @SuppressLint("RestrictedApi")
    override fun dispatchKeyEvent(event: KeyEvent): Boolean = onShortcut(event) || super.dispatchKeyEvent(event)

    /** The list that the system shows after Meta and /. */
    override fun onProvideKeyboardShortcuts(data: MutableList<KeyboardShortcutGroup>, menu: Menu?, deviceId: Int) {
        super.onProvideKeyboardShortcuts(data, menu, deviceId)
        val items = shortcuts.mapNotNull { shortcut -> shortcut.key?.let { KeyboardShortcutInfo(shortcut.label, it, shortcut.modifiers) } }
        data += KeyboardShortcutGroup(getString(R.string.app_name), items)
    }
}
