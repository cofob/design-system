package dev.cofob.examples.admin.pages.members

import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfCheckbox
import dev.cofob.design.CfCheckboxGroup
import dev.cofob.design.CfOption
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.examples.admin.components.Loaded
import dev.cofob.examples.admin.components.MutedText
import dev.cofob.examples.admin.components.Section
import dev.cofob.examples.admin.components.Stack
import dev.cofob.examples.admin.data.Access
import dev.cofob.examples.admin.data.Permission
import dev.cofob.examples.admin.data.Role
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.store.Store
import dev.cofob.examples.admin.store.changeAccess

/** An owner always has all rights, so nobody can lock the team out. */
private val Access.fixed: Boolean get() = role == Role.Owner

/** A table with a column for each role, and on a phone a list for each role. */
@Composable
fun AccessOfRoles(store: Store, modifier: Modifier) = Stack(modifier) {
    Loaded("access table", store.access) { roles ->
        val title = { access: Access -> "${access.role.label} (${store.members.items.count { it.role == access.role }})" }
        BoxWithConstraints {
            if (maxWidth >= 720.dp) {
                AccessTable(store, roles, title)
            } else {
                Stack(Modifier.verticalScroll(rememberScrollState())) {
                    for (access in roles) {
                        Section(title(access)) {
                            CfCheckboxGroup(
                                Permission.entries.map { CfOption(it, it.title, it.description) },
                                access.permissions,
                                { store.changeAccess(access.role, it) },
                                "Access of ${access.role.label}",
                                enabled = !access.fixed,
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AccessTable(store: Store, roles: List<Access>, title: (Access) -> String) {
    val action = CfTableColumn<Permission>("Action", 2f) {
        Column {
            Text(it.title)
            MutedText(it.description)
        }
    }
    val columns = roles.map { access ->
        CfTableColumn<Permission>(title(access)) { permission ->
            CfCheckbox(
                permission in access.permissions,
                { store.changeAccess(access.role, if (it) access.permissions + permission else access.permissions - permission) },
                "${permission.title}: ${access.role.label}",
                enabled = !access.fixed,
                labelHidden = true,
            )
        }
    }
    CfTable(
        Permission.entries,
        listOf(action) + columns,
        "Access of each role",
        minWidth = 704.dp,
        striped = false,
        mutedHeader = true,
        verticalAlignment = Alignment.CenterVertically,
    )
}
