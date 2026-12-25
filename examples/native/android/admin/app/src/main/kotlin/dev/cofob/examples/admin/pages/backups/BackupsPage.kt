package dev.cofob.examples.admin.pages.backups

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAlert
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfCombobox
import dev.cofob.design.CfDescription
import dev.cofob.design.CfDescriptionList
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfLink
import dev.cofob.design.CfList
import dev.cofob.design.CfListItem
import dev.cofob.design.CfMenuItem
import dev.cofob.design.CfMeter
import dev.cofob.design.CfOption
import dev.cofob.design.CfProgress
import dev.cofob.design.CfSize
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.CfTone
import dev.cofob.design.CofobTheme
import dev.cofob.examples.admin.Ago
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.AppDialog
import dev.cofob.examples.admin.BackupsKey
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.R
import dev.cofob.examples.admin.components.FilterSelect
import dev.cofob.examples.admin.components.FormDialog
import dev.cofob.examples.admin.components.FormFailure
import dev.cofob.examples.admin.components.IconAction
import dev.cofob.examples.admin.components.ListWithPanels
import dev.cofob.examples.admin.components.Loaded
import dev.cofob.examples.admin.components.MainAction
import dev.cofob.examples.admin.components.MenuButton
import dev.cofob.examples.admin.components.MutedText
import dev.cofob.examples.admin.components.Page
import dev.cofob.examples.admin.components.Section
import dev.cofob.examples.admin.components.Stack
import dev.cofob.examples.admin.components.rememberSubmit
import dev.cofob.examples.admin.data.Backup
import dev.cofob.examples.admin.data.BackupKind
import dev.cofob.examples.admin.data.ServiceType
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.store.Store
import dev.cofob.examples.admin.store.deleteBackup
import dev.cofob.examples.admin.store.startRestore

private const val LARGEST = 10

@Composable
fun BackupsPage(app: App, key: BackupsKey) {
    val store = app.store
    var service by rememberSaveable { mutableStateOf(key.serviceId) }
    var kind by rememberSaveable { mutableStateOf<BackupKind?>(null) }
    var restoring by remember { mutableStateOf<Backup?>(null) }
    val results = store.backups.items
        .filter { (service == null || it.serviceId == service) && (kind == null || it.kind == kind) }
        .sortedByDescending { it.createdAt }

    Page(app, "Backups", actions = { MainAction(it, "Import backup") { app.navigator.dialog = AppDialog.ImportBackup } }, scrollable = false) {
        ListWithPanels("Backups", "Storage", { BackupStorage(store.backups.items) }) { modifier ->
            Stack(modifier) {
                BackupFilters(store, service, { service = it }, kind) { kind = it }
                Loaded("backups", store.backups) {
                    if (results.isEmpty()) {
                        CfEmptyState("No backups match the filters")
                    } else {
                        val size = LocalFormat.current.bytes(results.sumOf { it.size })
                        MutedText("${results.size} ${if (results.size == 1) "backup" else "backups"}, $size")
                        BackupRows(app, results, Modifier.weight(1f, fill = false)) { restoring = it }
                    }
                }
            }
        }
    }
    restoring?.let { RestoreDialog(app, it) { restoring = null } }
}

@Composable
private fun BackupFilters(store: Store, service: String?, onServiceChange: (String?) -> Unit, kind: BackupKind?, onKindChange: (BackupKind?) -> Unit) {
    // Backups can belong to services that are deleted.
    val names = (store.backups.items.map { it.serviceId } + store.services.items.map { it.id }).distinct().sorted()
    Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
        // The field takes its text from the selected option, so it waits for the options.
        key(names.isEmpty()) {
            CfCombobox(
                names.map { CfOption(it, it) },
                service,
                onServiceChange,
                "Service",
                Modifier.weight(1f),
                placeholder = "All services",
                clearable = true,
            )
        }
        FilterSelect("Kind", "All kinds", BackupKind.entries, kind, Modifier.weight(1f), onKindChange)
    }
}

/** A table in a wide window, and a list on a phone. */
@Composable
private fun BackupRows(app: App, backups: List<Backup>, modifier: Modifier, onRestore: (Backup) -> Unit) = BoxWithConstraints(modifier) {
    val format = LocalFormat.current
    if (maxWidth >= 720.dp) return@BoxWithConstraints BackupTable(app, backups, onRestore)
    CfList(
        backups.map { backup ->
            val size = format.bytes(backup.size)
            val state = backup.restore?.let { "restoring ${it.targetId}, ${it.progress}%" }
            CfListItem(
                backup.id,
                backup.serviceId,
                state ?: "${format.ago(backup.createdAt)}, ${backup.kind.label}, $size",
                trailing = {
                    MenuButton("Actions for ${backup.serviceId}, ${format.dateTime(backup.createdAt)}", backupMenu(app.store, backup)) { item ->
                        when (item.id) {
                            "restore" -> onRestore(backup)
                            "open" -> app.navigator.openService(backup.serviceId)
                            "delete" -> app.store.deleteBackup(backup)
                        }
                    }
                },
            )
        },
        label = "Backups",
    )
}

private fun backupMenu(store: Store, backup: Backup) = listOf(
    CfMenuItem("restore", "Restore", enabled = backup.restore == null),
    CfMenuItem("open", "Open service", enabled = store.services.items.any { it.id == backup.serviceId }),
    CfMenuItem("delete", "Delete", enabled = backup.restore == null, destructive = true),
)

@Composable
private fun BackupTable(app: App, backups: List<Backup>, onRestore: (Backup) -> Unit) {
    val format = LocalFormat.current
    val services = app.store.services.resource.data
    CfTable(
        backups,
        listOf(
            CfTableColumn("Service", 1.4f) { backup ->
                if (services == null || services.any { it.id == backup.serviceId }) {
                    CfLink(backup.serviceId, { app.navigator.openService(backup.serviceId) })
                } else {
                    Column {
                        Text(backup.serviceId)
                        MutedText("deleted")
                    }
                }
            },
            CfTableColumn("Created") { Ago(it.createdAt) },
            CfTableColumn("Kind") { Text(it.kind.label) },
            CfTableColumn("Size", numeric = true) { Text(format.bytes(it.size)) },
            CfTableColumn("Actions", 1.4f) { backup ->
                val name = "${backup.serviceId}, ${format.dateTime(backup.createdAt)}"
                val restore = backup.restore
                if (restore != null) {
                    CfProgress(restore.progress.toFloat(), label = "Restoring ${restore.targetId}", max = 100f)
                } else {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        CfButton(
                            { onRestore(backup) },
                            Modifier.semantics { contentDescription = "Restore $name" },
                            variant = CfButtonVariant.Secondary,
                            size = CfSize.Sm,
                        ) { Text("Restore") }
                        IconAction("Delete $name", R.drawable.ic_trash_2) { app.store.deleteBackup(backup) }
                    }
                }
            },
        ),
        "Backups",
        key = { it.id },
        minWidth = 704.dp,
        striped = false,
        mutedHeader = true,
        verticalAlignment = Alignment.CenterVertically,
    )
}

@Composable
private fun BackupStorage(backups: List<Backup>) {
    val format = LocalFormat.current
    val services = backups.groupBy({ it.serviceId }, { it.size }).mapValues { it.value.sum() }.entries.sortedByDescending { it.value }.take(LARGEST)
    if (services.isEmpty()) return
    Section("Largest services") {
        val largest = services.first().value.toFloat()
        for ((id, size) in services) CfMeter(size.toFloat(), label = id, max = largest, valueLabel = format.bytes(size))
    }
    Section("Kinds") {
        CfDescriptionList(
            BackupKind.entries.map { kind ->
                val items = backups.filter { it.kind == kind }
                CfDescription(kind.label, "${format.number(items.size)}, ${format.bytes(items.sumOf { it.size })}")
            },
            sideBySide = true,
            termWidth = 128.dp,
            divided = true,
        )
    }
}

@Composable
private fun RestoreDialog(app: App, backup: Backup, onClose: () -> Unit) {
    val format = LocalFormat.current
    val services = app.store.services.items
    // The service of the backup is the first choice, if it still exists.
    var chosen by rememberSaveable { mutableStateOf<String?>(backup.serviceId) }
    val target = services.find { it.id == chosen }
    val submit = rememberSubmit()
    FormDialog(
        "Restore the backup of ${backup.serviceId}",
        "Restore",
        submit,
        onClose,
        {
            if (target != null) {
                submit.run {
                    app.store.startRestore(backup.id, target.id)
                    onClose()
                }
            }
        },
        description = "${format.dateTime(backup.createdAt)}, ${format.bytes(backup.size)}",
        variant = CfButtonVariant.Danger,
        enabled = target != null,
    ) {
        FormFailure("The restore did not start", submit.error)
        CfCombobox(
            services.filter { it.type == ServiceType.Web }.sortedBy { it.id }.map { CfOption(it.id, it.id, it.region.name) },
            target?.id,
            { chosen = it },
            "Restore to",
        )
        if (target != null) {
            CfAlert(title = "All data of ${target.id} is replaced", tone = CfTone.Warning) { Text("The service stops during the restore.") }
        }
    }
}
