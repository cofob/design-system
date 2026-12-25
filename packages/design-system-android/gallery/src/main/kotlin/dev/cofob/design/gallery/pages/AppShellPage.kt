package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Icon
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfContainer
import dev.cofob.design.CfHeading
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfNavItem
import dev.cofob.design.CfNavScaffold
import dev.cofob.design.CfNavbar
import dev.cofob.design.CfSidebarGroup
import dev.cofob.design.CfSidebarScaffold
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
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

@Composable
fun AppShellNavigationExample() {
    var current by remember { mutableStateOf("Blog") }
    val items = listOf("Blog" to Icons.FileText, "Projects" to Icons.Package).map { (label, icon) ->
        CfNavItem(label, label == current, { Icon(icon, contentDescription = null) }) { current = label }
    }
    CfNavScaffold(items, Modifier.height(320.dp), topBar = { CfNavbar(title = { Text("Field notes") }) }) { padding ->
        CfContainer(Modifier.padding(padding)) { CfHeading("Latest entries", level = 1) }
    }
}

@Composable
fun AppShellSidebarExample() {
    val groups = listOf(CfSidebarGroup("admin", listOf(CfNavItem("Orders", true) {}, CfNavItem("Customers") {})))
    CfSidebarScaffold(groups, Modifier.height(320.dp), label = "Admin") { openMenu ->
        Column {
            CfNavbar(
                title = { Text("Shop") },
                navigation = {
                    openMenu?.let {
                        CfIconButton(it, "Menu", variant = CfButtonVariant.Ghost) { Icon(Icons.Menu, contentDescription = null) }
                    }
                },
            )
            CfContainer { CfHeading("Orders", level = 1) }
        }
    }
}

val AppShellPage = Page(
    "AppShell",
    listOf(
        Example("Basic") { AppShellExample() },
        Example("With navigation") { AppShellNavigationExample() },
        Example("With a sidebar") { AppShellSidebarExample() },
    ),
)
