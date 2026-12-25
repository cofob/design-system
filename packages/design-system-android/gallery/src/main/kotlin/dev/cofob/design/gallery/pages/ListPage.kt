package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAvatar
import dev.cofob.design.CfBadge
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfList
import dev.cofob.design.CfListItem
import dev.cofob.design.CfListVariant
import dev.cofob.design.CfSize
import dev.cofob.design.CfSwitch
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page

@Composable
fun ListExample() {
    CfList(
        listOf(
            CfListItem("photos", "Photos", "1,204 files", trailing = { Text("18 GB") }),
            CfListItem("documents", "Documents", "86 files", trailing = { Text("420 MB") }),
        ),
    )
}

@Composable
fun ListVariantsExample() {
    val regions = listOf(
        CfListItem("frankfurt", "Frankfurt", trailing = { Text("12 ms") }),
        CfListItem("helsinki", "Helsinki", trailing = { Text("31 ms") }),
    )
    Column(verticalArrangement = Arrangement.spacedBy(24.dp)) {
        CfListVariant.entries.forEach { CfList(regions, label = it.name, variant = it) }
    }
}

@Composable
fun ListLinksExample() {
    val folder: @Composable () -> Unit = { Icon(Icons.Folder, contentDescription = null) }
    CfList(
        listOf(
            CfListItem("infra", "infra", "Servers and DNS", folder, { CfBadge("Private") }) {},
            CfListItem("website", "website", "Blog and photos", folder, { CfBadge("Public") }) {},
        ),
        variant = CfListVariant.Bordered,
    )
}

@Composable
fun ListActionsExample() {
    var members by remember { mutableStateOf(listOf("Ada Lovelace" to "Owner", "Alan Turing" to "Editor")) }
    CfList(
        members.map { member ->
            val (name, role) = member
            CfListItem(
                name,
                name,
                role,
                leading = { CfAvatar(name, contentDescription = null) },
                trailing = {
                    CfButton(
                        { members = members - member },
                        Modifier.semantics { contentDescription = "Remove $name" },
                        variant = CfButtonVariant.Secondary,
                        size = CfSize.Sm,
                    ) { Text("Remove") }
                },
            ) {}
        },
        label = "Members",
    )
}

@Composable
fun ListSettingsExample() {
    var backups by remember { mutableStateOf(true) }
    var previews by remember { mutableStateOf(false) }
    CfList(
        listOf(
            CfListItem("backups", "Backups", "Every night at 02:00.", trailing = {
                CfSwitch(backups, { backups = it }, "Backups", labelHidden = true)
            }),
            CfListItem("previews", "Preview deployments", "One for each pull request.", trailing = {
                CfSwitch(previews, { previews = it }, "Preview deployments", labelHidden = true)
            }),
        ),
    )
}

@Composable
fun ListSessionsExample() {
    CfList(
        listOf(
            CfListItem(
                "laptop",
                "Firefox on Linux",
                "Berlin, now",
                leading = { Icon(Icons.Laptop, contentDescription = null) },
                trailing = { CfBadge("This device", tone = CfTone.Success) },
            ),
            CfListItem(
                "phone",
                "Safari on iPhone",
                "Berlin, 2 hours ago",
                leading = { Icon(Icons.Smartphone, contentDescription = null) },
                trailing = {
                    CfButton(
                        {},
                        Modifier.semantics { contentDescription = "Sign out Safari on iPhone" },
                        variant = CfButtonVariant.Secondary,
                        size = CfSize.Sm,
                    ) { Text("Sign out") }
                },
            ),
        ),
        variant = CfListVariant.Bordered,
    )
}

val ListPage = Page(
    "List",
    listOf(
        Example("Basic") { ListExample() },
        Example("Variants") { ListVariantsExample() },
        Example("Rows that open a page") { ListLinksExample() },
        Example("With actions") { ListActionsExample() },
        Example("Settings") { ListSettingsExample() },
        Example("Sessions") { ListSessionsExample() },
    ),
)
