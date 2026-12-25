package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfLink
import dev.cofob.design.CfNavItem
import dev.cofob.design.CfNavbar
import dev.cofob.design.CfSidebar
import dev.cofob.design.CfSidebarGroup
import dev.cofob.design.CfSidebarScaffold
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page

/** The links with one of them selected. */
@Composable
private fun links(vararg labels: String, selected: Int? = 0): List<CfNavItem> {
    var current by rememberSaveable { mutableStateOf(selected) }
    return labels.mapIndexed { index, label -> CfNavItem(label, index == current) { current = index } }
}

@Composable
fun SidebarExample() {
    CfSidebar(listOf(CfSidebarGroup("site", links("Components", "Foundations", "Installation"))))
}

@Composable
fun SidebarIconsExample() {
    val icon: (ImageVector) -> @Composable () -> Unit = { { Icon(it, contentDescription = null) } }
    val items = listOf(
        CfNavItem("Overview", true, icon(Icons.House)) {},
        CfNavItem("Inbox", icon = icon(Icons.Inbox), badge = "12") {},
        CfNavItem("Members", icon = icon(Icons.Users)) {},
    )
    CfSidebar(listOf(CfSidebarGroup("team", items)), label = "Team")
}

@Composable
fun SidebarCollapsibleExample() {
    val groups = listOf(
        CfSidebarGroup("start", links("Setup", selected = null), "Start"),
        CfSidebarGroup("guides", links("Themes", "Forms"), "Guides", collapsible = true),
        CfSidebarGroup("reference", links("Tokens", "Types", selected = null), "Reference", collapsible = true, initiallyOpen = false),
    )
    CfSidebar(groups, label = "Documentation")
}

@Composable
fun SidebarHeaderFooterExample() {
    CfSidebar(
        listOf(CfSidebarGroup("content", links("Posts", "Comments"))),
        Modifier.height(320.dp),
        label = "Admin",
        header = { Text("Field notes", fontWeight = FontWeight.Bold) },
        footer = { CfLink("Log out", onClick = {}) },
    )
}

@Composable
fun SidebarDrawerExample() {
    val groups = listOf(CfSidebarGroup("settings", links("Profile", "Billing")))
    CfSidebarScaffold(groups, Modifier.height(320.dp), label = "Settings") { openMenu ->
        Column {
            CfNavbar(
                title = { Text(groups.single().items.first { it.selected }.label) },
                navigation = {
                    openMenu?.let {
                        CfIconButton(it, label = "Settings", variant = CfButtonVariant.Ghost) {
                            Icon(Icons.Menu, contentDescription = null)
                        }
                    }
                },
            )
            Text("From 768 dp, the sidebar is always visible.", Modifier.padding(16.dp))
        }
    }
}

val SidebarPage = Page(
    "Sidebar",
    listOf(
        Example("Basic") { SidebarExample() },
        Example("Icons and badges") { SidebarIconsExample() },
        Example("Collapsible groups") { SidebarCollapsibleExample() },
        Example("Header and footer") { SidebarHeaderFooterExample() },
        Example("In a drawer on phones") { SidebarDrawerExample() },
    ),
)
