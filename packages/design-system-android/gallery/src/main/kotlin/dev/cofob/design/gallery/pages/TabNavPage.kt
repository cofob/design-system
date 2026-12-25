package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import dev.cofob.design.CfNavItem
import dev.cofob.design.CfTabNav
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
private fun links(labels: List<String>, selected: String): List<CfNavItem> {
    var current by rememberSaveable { mutableStateOf(selected) }
    return labels.map { CfNavItem(it, it == current) { current = it } }
}

@Composable
fun TabNavExample() {
    CfTabNav(links(listOf("Overview", "Issues", "Settings"), "Overview"), label = "Project")
}

@Composable
fun TabNavManyExample() {
    val labels = listOf(
        "Profile", "Security", "Notifications", "Appearance", "Languages", "Connections",
        "Developers", "Billing", "Invoices", "Members", "Exports", "Audit log",
    )
    CfTabNav(links(labels, "Exports"), label = "Account")
}

val TabNavPage = Page(
    "TabNav",
    listOf(
        Example("Basic") { TabNavExample() },
        Example("Many links") { TabNavManyExample() },
    ),
)
