package dev.cofob.design.gallery.pages

import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfThemeToggle
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page

@Composable
fun ThemeToggleExample() {
    var mode by remember { mutableStateOf(CfColorMode.System) }
    CfThemeToggle(mode, { mode = it })
}

@Composable
fun ThemeToggleLabelsExample() {
    var mode by remember { mutableStateOf(CfColorMode.System) }
    CfThemeToggle(mode, { mode = it }, label = { it.name })
}

@Composable
fun ThemeToggleCycleExample() {
    var mode by remember { mutableStateOf(CfColorMode.Light) }
    CfThemeToggle(mode, { mode = it }, cycle = listOf(CfColorMode.Light, CfColorMode.Dark))
}

@Composable
fun ThemeToggleIconOnlyExample() {
    var dark by remember { mutableStateOf(false) }
    CfIconButton(onClick = { dark = !dark }, label = if (dark) "Switch to light theme" else "Switch to dark theme") {
        Icon(if (dark) Icons.Sun else Icons.Moon, contentDescription = null)
    }
}

val ThemeTogglePage = Page(
    "ThemeToggle",
    listOf(
        Example("Basic") { ThemeToggleExample() },
        Example("Labels") { ThemeToggleLabelsExample() },
        Example("Two themes") { ThemeToggleCycleExample() },
        Example("Icon only") { ThemeToggleIconOnlyExample() },
    ),
    control = true,
)
