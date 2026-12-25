package dev.cofob.examples.admin.pages.members

import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAvatar
import dev.cofob.design.CfBadge
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfList
import dev.cofob.design.CfListItem
import dev.cofob.design.CfMenuEntry
import dev.cofob.design.CfMenuGroup
import dev.cofob.design.CfMenuItem
import dev.cofob.design.CfMenuItemType
import dev.cofob.design.CfOption
import dev.cofob.design.CfSelect
import dev.cofob.design.CfSize
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.CfTone
import dev.cofob.design.CfTooltip
import dev.cofob.design.CofobTheme
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.PageSearch
import dev.cofob.examples.admin.R
import dev.cofob.examples.admin.components.FilterSelect
import dev.cofob.examples.admin.components.IconAction
import dev.cofob.examples.admin.components.Loaded
import dev.cofob.examples.admin.components.MenuButton
import dev.cofob.examples.admin.components.MutedText
import dev.cofob.examples.admin.components.Stack
import dev.cofob.examples.admin.data.Member
import dev.cofob.examples.admin.data.Role
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.store.Store
import dev.cofob.examples.admin.store.countServices
import dev.cofob.examples.admin.store.removeMember
import dev.cofob.examples.admin.store.updateMember
import kotlinx.coroutines.launch

private val roleOptions = Role.entries.map { CfOption(it, it.label) }

@Composable
fun Members(app: App, initialQuery: String, modifier: Modifier) = Stack(modifier) {
    val query = rememberTextFieldState(initialQuery)
    var role by rememberSaveable { mutableStateOf<Role?>(null) }
    val members = app.store.members.items
        .filter { (role == null || it.role == role) && "${it.name} ${it.email}".contains(query.text.trim(), ignoreCase = true) }
        .sortedWith(compareBy({ it.invited }, { it.name }))
    Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2), verticalAlignment = Alignment.Bottom) {
        PageSearch(app, query, Modifier.weight(1.4f))
        FilterSelect("Role", "All roles", Role.entries, role, Modifier.weight(1f)) { role = it }
    }
    Loaded("members", app.store.members) {
        if (members.isEmpty()) {
            CfEmptyState("No members match the filters")
        } else {
            BoxWithConstraints(Modifier.weight(1f, fill = false)) {
                if (maxWidth >= 720.dp) MemberTable(app.store, members) else MemberList(app.store, members)
            }
        }
    }
}

private fun Store.changeRole(member: Member, role: Role) {
    if (role != member.role) scope.launch { val _ = updateMember(member.copy(role = role)) }
}

private val Member.removeLabel: String get() = if (invited) "Withdraw the invitation" else "Remove"

@Composable
private fun Member.lastActive(): String {
    val time = LocalFormat.current.ago(lastActiveAt)
    return if (invited) "invited $time" else if (online) "online" else time
}

@Composable
private fun MemberList(store: Store, members: List<Member>) = CfList(
    members.map { member ->
        val services = if (member.serviceIds.isEmpty()) "all services" else countServices(member.serviceIds.size)
        val security = if (member.invited || member.twoFactor) "" else ", two-factor off"
        CfListItem(
            member.id,
            member.name,
            "${member.role.label}, $services, ${member.lastActive()}$security",
            leading = { MemberAvatar(member, contentDescription = null) },
            trailing = { MenuButton("Actions for ${member.name}", memberMenu(member)) { store.runMemberAction(member, it.id) } },
        )
    },
    label = "Members",
)

private fun memberMenu(member: Member): List<CfMenuEntry> = listOf(
    CfMenuGroup(
        "role",
        "Role",
        Role.entries.map { CfMenuItem(it.name, it.label, type = CfMenuItemType.Radio, checked = it == member.role) },
    ),
    CfMenuGroup("danger", items = listOf(CfMenuItem("remove", member.removeLabel, destructive = true))),
)

private fun Store.runMemberAction(member: Member, action: String) {
    if (action == "remove") removeMember(member) else changeRole(member, Role.valueOf(action))
}

@Composable
private fun MemberAvatar(member: Member, contentDescription: String?) =
    CfAvatar(member.name, contentDescription = contentDescription, size = CfSize.Sm, dot = member.online, badgeLabel = "online")

@Composable
private fun MemberTable(store: Store, members: List<Member>) = CfTable(
    members,
    listOf(
        CfTableColumn("Name", 2f) {
            Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2), verticalAlignment = Alignment.CenterVertically) {
                MemberAvatar(it, contentDescription = null)
                Column {
                    Text(it.name)
                    if (!it.invited) MutedText(it.email)
                }
            }
        },
        CfTableColumn("Role", 1.2f) { member ->
            CfSelect(
                roleOptions,
                member.role,
                { store.changeRole(member, it) },
                Modifier.semantics { contentDescription = "Role of ${member.name}" },
                size = CfSize.Sm,
            )
        },
        CfTableColumn("Services") { ServicesOf(it) },
        CfTableColumn("Two-factor") { if (it.twoFactor) Text("on") else if (!it.invited) CfBadge("off", tone = CfTone.Warning) },
        CfTableColumn("Last active", 1.2f) { Text(it.lastActive()) },
        CfTableColumn("Actions", width = 96.dp) { member ->
            val label = if (member.invited) "Withdraw the invitation for ${member.email}" else "Remove ${member.name}"
            IconAction(label, R.drawable.ic_x) { store.removeMember(member) }
        },
    ),
    "Members",
    key = { it.id },
    minWidth = 896.dp,
    striped = false,
    mutedHeader = true,
    verticalAlignment = Alignment.CenterVertically,
)

@Composable
private fun ServicesOf(member: Member) {
    if (member.serviceIds.isEmpty()) return Text("all")
    CfTooltip(member.serviceIds.joinToString()) { Text("${member.serviceIds.size}", Modifier.focusable()) }
}
