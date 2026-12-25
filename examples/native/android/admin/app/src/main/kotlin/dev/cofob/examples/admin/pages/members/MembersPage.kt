package dev.cofob.examples.admin.pages.members

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAvatar
import dev.cofob.design.CfNavItem
import dev.cofob.design.CfSize
import dev.cofob.design.CfTabNav
import dev.cofob.design.CofobTheme
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.AppDialog
import dev.cofob.examples.admin.MembersKey
import dev.cofob.examples.admin.components.MainAction
import dev.cofob.examples.admin.components.MutedText
import dev.cofob.examples.admin.components.Page
import dev.cofob.examples.admin.components.Section
import dev.cofob.examples.admin.components.Stack
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.store.Store

@Composable
fun MembersPage(app: App, page: MembersKey) {
    var access by rememberSaveable { mutableStateOf(page.access) }
    val invite = @Composable { wide: Boolean -> if (!access) MainAction(wide, "Invite") { app.navigator.dialog = AppDialog.InviteMembers } }
    Page(app, if (access) "Access" else "Members", actions = invite, scrollable = false) {
        CfTabNav(
            listOf(CfNavItem("Members", !access) { access = false }, CfNavItem("Access", access) { access = true }),
            label = "Pages of the team",
        )
        BoxWithConstraints(Modifier.weight(1f)) {
            val list = @Composable { modifier: Modifier -> if (access) AccessOfRoles(app.store, modifier) else Members(app, page.query, modifier) }
            if (maxWidth >= 1000.dp) {
                Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space4)) {
                    list(Modifier.weight(3f))
                    Stack(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
                        if (access) RoleMembers(app.store) else RolePermissions(app.store)
                    }
                }
            } else {
                list(Modifier)
            }
        }
    }
}

/** What each role can do. */
@Composable
private fun RolePermissions(store: Store) {
    for ((role, permissions) in store.access.items) {
        Section(role.label) {
            if (permissions.isEmpty()) MutedText("No rights")
            Stack(gap = CofobTheme.metrics.space2) { for (permission in permissions.sorted()) Text(permission.title) }
        }
    }
}

/** Who has each role. */
@Composable
private fun RoleMembers(store: Store) {
    for ((role, members) in store.members.items.groupBy { it.role }.toSortedMap()) {
        Section(role.label) {
            for (member in members.sortedBy { it.name }) {
                Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space3), verticalAlignment = Alignment.CenterVertically) {
                    CfAvatar(member.name, contentDescription = null, size = CfSize.Sm)
                    Text(member.name)
                }
            }
        }
    }
}
