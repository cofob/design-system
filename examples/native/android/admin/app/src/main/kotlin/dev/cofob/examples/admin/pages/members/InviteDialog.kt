package dev.cofob.examples.admin.pages.members

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.input.KeyboardType
import dev.cofob.design.CfCombobox
import dev.cofob.design.CfOption
import dev.cofob.design.CfRadioGroup
import dev.cofob.design.CfTagsInput
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.components.FormDialog
import dev.cofob.examples.admin.components.FormFailure
import dev.cofob.examples.admin.components.rememberSubmit
import dev.cofob.examples.admin.data.Role
import dev.cofob.examples.admin.server.ApiError
import dev.cofob.examples.admin.store.inviteMembers

private const val MAX_INVITATIONS = 10
private val roles = listOf(
    CfOption(Role.Admin, "Admin", "Everything without billing"),
    CfOption(Role.Developer, "Developer", "Deploys, variables, and backups"),
    CfOption(Role.Viewer, "Viewer", "Reads only"),
)
private val email = Regex("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")

fun isEmail(text: String): Boolean = email.matches(text)

@Composable
fun InviteDialog(app: App, onClose: () -> Unit) {
    var emails by rememberSaveable { mutableStateOf(emptyList<String>()) }
    var role by rememberSaveable { mutableStateOf(Role.Developer) }
    var serviceIds by rememberSaveable { mutableStateOf(emptySet<String>()) }
    val services = app.store.services.items.sortedBy { it.id }.map { CfOption(it.id, it.id, it.description) }
    val submit = rememberSubmit()
    FormDialog("Invite members", "Send", submit, onClose, {
        submit.run {
            if (emails.isEmpty()) throw ApiError("The invitation has errors.", mapOf("emails" to "Enter an email address."))
            app.store.inviteMembers(emails, role, serviceIds)
            onClose()
        }
    }) {
        FormFailure("The invitations were not sent", submit.error)
        CfTagsInput(
            emails,
            { emails = it },
            "Email addresses",
            required = true,
            hint = "Press Enter after each address.",
            error = submit.field("emails"),
            max = MAX_INVITATIONS,
            validate = { if (isEmail(it)) null else "$it is not an email address." },
            keyboardType = KeyboardType.Email,
        )
        CfRadioGroup(roles, role, { role = it }, "Role")
        CfCombobox(
            services,
            serviceIds,
            { serviceIds = it },
            "Services",
            hint = "Without a selection, the members can open all services.",
        )
    }
}
