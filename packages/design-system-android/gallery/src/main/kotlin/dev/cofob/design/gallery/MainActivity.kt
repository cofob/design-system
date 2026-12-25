package dev.cofob.design.gallery

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfDensity
import dev.cofob.design.CfOption
import dev.cofob.design.CfSegmentedControl
import dev.cofob.design.CfSelect
import dev.cofob.design.CfStyle
import dev.cofob.design.CofobTheme

/**
 * The start values come from the intent, for screenshots:
 * `am start -n dev.cofob.design.gallery/.MainActivity --es page Button --es style System --es mode Dark --es density Compact`
 */
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            var page by rememberSaveable { mutableStateOf(intent.getStringExtra("page")) }
            var system by rememberSaveable { mutableStateOf(intent.getStringExtra("style") == "System") }
            var mode by rememberSaveable { mutableStateOf(extra("mode", CfColorMode.System)) }
            var density by rememberSaveable { mutableStateOf(extra("density", CfDensity.Comfortable)) }
            val dark = mode == CfColorMode.Dark || mode == CfColorMode.System && isSystemInDarkTheme()
            LaunchedEffect(dark) {
                val bars = SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT) { dark }
                enableEdgeToEdge(bars, bars)
            }
            CofobTheme(if (system) CfStyle.System else CfStyle.Cofob, mode, density) {
                Gallery(
                    page = pages.find { it.title == page },
                    onPageChange = { page = it?.title },
                    settings = {
                        val styles = listOf(CfOption(false, "cofob"), CfOption(true, "system"))
                        CfSegmentedControl(styles, system, { system = it }, "Style", labelHidden = true, fullWidth = true)
                        val modes = CfColorMode.entries.map { CfOption(it, it.name) }
                        CfSegmentedControl(modes, mode, { mode = it }, "Theme", labelHidden = true, fullWidth = true)
                        val densities = CfDensity.entries.map { CfOption(it, it.name) }
                        CfSelect(densities, density, { density = it }, label = "Density")
                    },
                )
            }
        }
    }

    private inline fun <reified T : Enum<T>> extra(name: String, default: T): T =
        intent.getStringExtra(name)?.let { enumValueOf<T>(it) } ?: default
}
