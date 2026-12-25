package dev.cofob.examples.admin.shell

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfCommand
import dev.cofob.design.CfCommandGroup
import dev.cofob.design.CfCommandPalette
import dev.cofob.examples.admin.AccountKey
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.AppDialog
import dev.cofob.examples.admin.BackupsKey
import dev.cofob.examples.admin.MembersKey
import dev.cofob.examples.admin.OverviewKey
import dev.cofob.examples.admin.ServiceKey
import dev.cofob.examples.admin.ServiceTab
import dev.cofob.examples.admin.ServicesKey
import dev.cofob.examples.admin.data.ServiceStatus
import dev.cofob.examples.admin.data.label

/** The commands with their actions. The palette only gives back the ID. */
private class ActionList(private val app: App) {
    private val actions = mutableMapOf<String, () -> Unit>()

    fun add(id: String, label: String, description: String? = null, keywords: List<String> = emptyList(), run: () -> Unit): CfCommand {
        actions[id] = run
        return CfCommand(id, label, description, keywords = keywords)
    }

    fun run(id: String) = actions[id]?.invoke()

    val pages = CfCommandGroup(
        "pages",
        "Pages",
        listOf(
            add("overview", "Overview", keywords = listOf("traffic", "incidents", "quotas")) { app.navigator.show(OverviewKey) },
            add("services", "Services", keywords = listOf("apps")) { app.navigator.show(ServicesKey()) },
            add("failed", "Services that failed", keywords = listOf("errors", "broken")) {
                app.navigator.show(ServicesKey(ServiceStatus.Failed))
            },
            add("backups", "Backups", keywords = listOf("restore", "import")) { app.navigator.show(BackupsKey()) },
            add("members", "Members", keywords = listOf("people", "team", "invitations")) { app.navigator.show(MembersKey()) },
            add("access", "Access", keywords = listOf("roles", "permissions")) { app.navigator.show(MembersKey(access = true)) },
            add("account", "Account", keywords = listOf("settings", "language", "time zone", "density")) { app.navigator.show(AccountKey) },
        ),
    )

    val general: CfCommandGroup
        get() {
            val store = app.store
            val deployments = store.services.items.map { it.id }.sorted().map { id -> add("deploy-$id", id) { app.deploy(id) } }
            val themes = CfColorMode.entries.map { mode ->
                add("theme-$mode", mode.name) { store.updateSettings { it.copy(colorMode = mode) } }
            }
            return CfCommandGroup(
                "actions",
                "Actions",
                listOf(
                    add("new-service", "Add a service") { app.navigator.dialog = AppDialog.AddService },
                    CfCommand("deploy", "Deploy a service", groups = listOf(CfCommandGroup("deploy-service", "Services", deployments))),
                    add("invite", "Invite members") { app.navigator.dialog = AppDialog.InviteMembers },
                    add("import", "Import a backup") { app.navigator.dialog = AppDialog.ImportBackup },
                    CfCommand(
                        "theme",
                        "Change the theme",
                        keywords = listOf("dark", "light"),
                        groups = listOf(CfCommandGroup("themes", "Theme", themes)),
                    ),
                    add("failures", if (store.settings.failing) "Turn off request failures" else "Turn on request failures") {
                        store.updateSettings { it.copy(failing = !it.failing) }
                    },
                    add("shortcuts", "Show the keyboard shortcuts") { app.navigator.dialog = AppDialog.Shortcuts },
                ),
            )
        }

    /** Finds services and members on the server while the person types. */
    suspend fun search(query: String): List<CfCommandGroup> {
        val (services, members) = app.store.request { services to members }
        val foundServices = services.filter { "${it.id} ${it.description}".contains(query, ignoreCase = true) }.take(8).map { service ->
            val pages = ServiceTab.entries.map { tab ->
                add("service-${service.id}-$tab", tab.name) { app.navigator.open(ServiceKey(service.id, tab)) }
            }
            CfCommand("service-${service.id}", service.id, service.description, groups = listOf(CfCommandGroup("pages", service.id, pages)))
        }
        val foundMembers = members.filter { "${it.name} ${it.email}".contains(query, ignoreCase = true) }.take(5).map { member ->
            add("member-${member.id}", member.name, member.email) { app.navigator.show(MembersKey(member.email)) }
        }
        return listOf(CfCommandGroup("services", "Services", foundServices), CfCommandGroup("members", "Members", foundMembers))
            .filter { it.commands.isNotEmpty() }
    }
}

@Composable
fun Commands(app: App, onClose: () -> Unit) {
    val actions = remember(app) { ActionList(app) }
    CfCommandPalette(
        onClose,
        { command ->
            onClose()
            actions.run(command.id)
        },
        groups = listOf(actions.pages, actions.general),
        placeholder = "Pages, actions, services, members",
        search = actions::search,
    )
}
