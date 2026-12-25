package dev.cofob.design.gallery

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
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.core.content.edit
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfDensity
import dev.cofob.design.CofobTheme

/**
 * Opens at the last page. The intent can set the start values, for screenshots:
 * `am start -n dev.cofob.design.gallery/.MainActivity --es page Button --es style System --es mode Dark --es density Compact`
 */
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val settings = getPreferences(MODE_PRIVATE)
        setContent {
            val theme = rememberThemeChoice {
                ThemeChoice(
                    intent.getStringExtra("style") == "System",
                    extra("mode", CfColorMode.System),
                    extra("density", CfDensity.Comfortable),
                )
            }
            val dark = theme.mode == CfColorMode.Dark || theme.mode == CfColorMode.System && isSystemInDarkTheme()
            LaunchedEffect(dark) {
                val bars = SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT) { dark }
                enableEdgeToEdge(bars, bars)
            }
            CofobTheme(theme.style, theme.mode, theme.density) {
                Gallery(
                    remember { Docs.load(this) },
                    intent.getStringExtra("page") ?: settings.getString("page", null),
                    theme,
                    onOpen = { settings.edit { putString("page", it) } },
                )
            }
        }
    }

    private inline fun <reified T : Enum<T>> extra(name: String, default: T): T =
        intent.getStringExtra(name)?.let { enumValueOf<T>(it) } ?: default

    /** The list that the system shows after Meta and /. */
    override fun onProvideKeyboardShortcuts(data: MutableList<KeyboardShortcutGroup>, menu: Menu?, deviceId: Int) {
        super.onProvideKeyboardShortcuts(data, menu, deviceId)
        val search = KeyboardShortcutInfo("Search", KeyEvent.KEYCODE_K, KeyEvent.META_CTRL_ON)
        data += KeyboardShortcutGroup(getString(R.string.app_name), listOf(search))
    }
}
