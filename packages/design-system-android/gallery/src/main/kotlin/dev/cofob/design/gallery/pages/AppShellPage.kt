package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfContainer
import dev.cofob.design.CfHeading
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

/** In an app, the scaffold fills the window. */
@Composable
fun AppShellExample() {
    val metrics = CofobTheme.metrics
    Scaffold(
        Modifier.height(320.dp),
        topBar = { CfContainer { Text("Field notes", Modifier.padding(vertical = metrics.space4)) } },
        bottomBar = { CfContainer { Text("Published under CC BY 4.0", Modifier.padding(vertical = metrics.space4)) } },
        contentWindowInsets = WindowInsets(0, 0, 0, 0),
    ) { padding ->
        CfContainer(Modifier.padding(padding)) { CfHeading("Latest entries", level = 1) }
    }
}

val AppShellPage = Page("AppShell", listOf(Example("Basic") { AppShellExample() }))
