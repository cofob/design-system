package dev.cofob.design.gallery.pages

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfBlueLine
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfCard
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfNavItem
import dev.cofob.design.CfNavScaffold
import dev.cofob.design.CfNavbar
import dev.cofob.design.CfThemeToggle
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page

private class Place(val label: String, val icon: ImageVector)

/** The places of an app. The app keeps the current one. */
@Composable
private fun navItems(vararg places: Place): List<CfNavItem> {
    var current by rememberSaveable { mutableStateOf(places.first().label) }
    return places.map { place ->
        CfNavItem(place.label, place.label == current, { Icon(place.icon, contentDescription = null) }) { current = place.label }
    }
}

@Composable
fun NavbarExample() {
    val items = navItems(Place("Blog", Icons.FileText), Place("Projects", Icons.Package), Place("About", Icons.Info))
    CfNavScaffold(items, Modifier.height(320.dp), topBar = { CfNavbar(title = { Text("Field notes") }) }) { padding ->
        Text(items.first { it.selected }.label, Modifier.padding(padding).padding(16.dp))
    }
}

@Composable
fun NavbarActionsExample() {
    var mode by rememberSaveable { mutableStateOf(CfColorMode.Light) }
    CfNavbar(
        title = { CfBlueLine("Docs") },
        navigation = {
            CfIconButton(onClick = {}, label = "Back", variant = CfButtonVariant.Ghost) {
                Icon(Icons.ArrowLeft, contentDescription = null)
            }
        },
    ) {
        CfThemeToggle(mode, { mode = it })
    }
}

@Composable
fun NavbarRailExample() {
    val items = navItems(Place("Shop", Icons.Package), Place("Cart", Icons.Wallet))
    Box(Modifier.horizontalScroll(rememberScrollState())) {
        CfNavScaffold(items, Modifier.requiredSize(600.dp, 320.dp), topBar = { CfNavbar(title = { Text("Tablet") }) }) { padding ->
            Text(items.first { it.selected }.label, Modifier.padding(padding).padding(16.dp))
        }
    }
}

@Composable
fun NavbarStickyExample() {
    val messages = listOf(
        "Your order left the warehouse.",
        "The meeting moved to Thursday.",
        "The invoice for July is ready.",
        "Two new comments on your photo.",
        "The backup finished at 03:12.",
        "Your library books are due on Friday.",
    )
    Column(Modifier.height(256.dp)) {
        CfNavbar(title = { Text("Messages") })
        LazyColumn(contentPadding = PaddingValues(vertical = 16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            items(messages) { CfCard(Modifier.fillMaxWidth()) { Text(it) } }
        }
    }
}

@Composable
fun NavbarBadgesExample() {
    val messages: @Composable () -> Unit = { Icon(Icons.Inbox, contentDescription = null) }
    val sent: @Composable () -> Unit = { Icon(Icons.Send, contentDescription = null) }
    val items = listOf(CfNavItem("Inbox", true, messages, badge = "5") {}, CfNavItem("Sent", icon = sent) {})
    CfNavScaffold(items, Modifier.height(224.dp), topBar = { CfNavbar(title = { Text("Mail") }) }) { padding ->
        Text("Five messages are new.", Modifier.padding(padding).padding(16.dp))
    }
}

val NavbarPage = Page(
    "Navbar",
    listOf(
        Example("Basic") { NavbarExample() },
        Example("Brand and actions") { NavbarActionsExample() },
        Example("From 600 dp") { NavbarRailExample() },
        Example("Sticky") { NavbarStickyExample() },
        Example("Badges") { NavbarBadgesExample() },
    ),
)
