package dev.cofob.examples.admin.store

import dev.cofob.design.CfToastAction
import dev.cofob.design.CfTone
import dev.cofob.examples.admin.data.Access
import dev.cofob.examples.admin.data.Backup
import dev.cofob.examples.admin.data.BackupKind
import dev.cofob.examples.admin.data.Deployment
import dev.cofob.examples.admin.data.DeploymentStatus
import dev.cofob.examples.admin.data.Incident
import dev.cofob.examples.admin.data.IncidentStatus
import dev.cofob.examples.admin.data.IncidentUpdate
import dev.cofob.examples.admin.data.Member
import dev.cofob.examples.admin.data.NewService
import dev.cofob.examples.admin.data.Permission
import dev.cofob.examples.admin.data.Role
import dev.cofob.examples.admin.data.ServiceSettings
import dev.cofob.examples.admin.data.ServiceStatus
import dev.cofob.examples.admin.server.ApiError
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private const val POLL_INTERVAL = 400L

fun countServices(count: Int): String = "$count ${if (count == 1) "service" else "services"}"

private fun nameServices(ids: Set<String>) = ids.singleOrNull() ?: countServices(ids.size)

/* Services */

suspend fun Store.createService(input: NewService) = services.put(request { createService(input) })

suspend fun Store.saveServiceSettings(id: String, settings: ServiceSettings) = services.put(request { updateService(id, settings) })

fun Store.setServicesRunning(ids: Set<String>, running: Boolean) {
    val status = if (running) ServiceStatus.Running else ServiceStatus.Stopped
    scope.launch {
        val done = services.change(ids, "${nameServices(ids)} did not ${if (running) "start" else "stop"}", { it.copy(status = status) }) {
            setServiceStatus(ids, status)
        }
        if (done) show("${nameServices(ids)} ${if (running) "started" else "stopped"}", tone = CfTone.Success)
    }
}

fun Store.restartServices(ids: Set<String>) {
    val name = nameServices(ids)
    track("Restarting $name", "$name restarted", "$name did not restart") {
        request { setServiceStatus(ids, ServiceStatus.Running) }
        services.load()
    }
}

fun Store.deleteServices(ids: Set<String>) {
    scope.launch {
        services.removeWithUndo(
            ids,
            title = "${nameServices(ids)} deleted",
            description = "The backups stay.",
            failure = "${nameServices(ids)} was not deleted",
            remove = { deleteServices(ids) },
            restore = { restoreServices(it) },
        )
    }
}

suspend fun Store.deleteServiceWithBackups(id: String) {
    request { deleteServiceWithBackups(id) }
    services.remove(setOf(id))
    backups.remove(backups.items.filter { it.serviceId == id }.mapTo(mutableSetOf()) { it.id })
    show("$id and its backups deleted")
}

/* Deployments */

/** Starts a deployment and returns when the server accepts it. A message shows the result later. */
suspend fun Store.startDeployment(serviceId: String, rollbackTo: Int? = null, onOpen: (Deployment) -> Unit): Deployment {
    val started = request { startDeployment(serviceId, rollbackTo) }
    deployments.put(started)
    val name = "$serviceId ${started.version}"
    track("Deploying $name", "$name is live", "$name is not live", CfToastAction("Open") { onOpen(started) }) { follow(started) }
    return started
}

/** Copies the running deployment into the store until it ends. */
private suspend fun Store.follow(started: Deployment) {
    var deployment = started
    while (deployment.status == DeploymentStatus.Running) {
        delay(POLL_INTERVAL)
        try {
            deployment = request { getDeployment(started.id) }
            deployments.put(deployment)
        } catch (_: ApiError) {
            // The deployment continues on the server. The next request can succeed.
        }
    }
    services.load()
    incidents.load()
    notifications.load()
    if (deployment.status != DeploymentStatus.Succeeded) {
        throw ApiError(deployment.steps[deployment.step].output.firstOrNull() ?: "The deployment was canceled.")
    }
}

suspend fun Store.cancelDeployment(id: String) = deployments.put(request { cancelDeployment(id) })

/* Backups */

fun Store.createBackup(serviceId: String, onOpen: () -> Unit) = track(
    "Backing up $serviceId",
    "Backup of $serviceId created",
    "No backup of $serviceId",
    CfToastAction("Open", onOpen),
) { backups.put(request { createBackup(serviceId, BackupKind.Manual) }) }

/** Uploads a file in parts and reports the progress from 0 to 1. */
suspend fun Store.importBackup(serviceId: String, size: Long, onProgress: (Float) -> Unit) {
    for (progress in 0 until 100 step 10) {
        delay(120)
        if (settings.failing && progress >= 40) throw ApiError("The connection was lost at 40%.")
        onProgress(progress / 100f)
    }
    backups.put(request { createBackup(serviceId, BackupKind.Imported, size) })
    onProgress(1f)
}

suspend fun Store.startRestore(id: String, targetId: String) {
    val started = request { startRestore(id, targetId) }
    backups.put(started)
    services.load()
    track("Restoring $targetId", "$targetId restored", "$targetId was not restored") {
        var backup = started
        while (backup.restore != null) {
            delay(POLL_INTERVAL)
            try {
                backup = request { getBackup(id) }
                backups.put(backup)
            } catch (_: ApiError) {
                // The restore continues on the server.
            }
        }
        services.load()
        notifications.load()
    }
}

fun Store.deleteBackup(backup: Backup) {
    scope.launch {
        backups.removeWithUndo(
            setOf(backup.id),
            title = "Backup of ${backup.serviceId} deleted",
            failure = "The backup was not deleted",
            remove = { deleteBackup(backup.id) },
            restore = { undeleteBackup(it.single()) },
        )
    }
}

/* Members */

suspend fun Store.updateMember(member: Member): Boolean =
    members.change(setOf(member.id), "${member.name} did not change", { member }) { updateMember(member) }

suspend fun Store.inviteMembers(emails: List<String>, role: Role, serviceIds: Set<String>) {
    members.put(request { invite(emails, role, serviceIds) })
    show(if (emails.size == 1) "1 invitation sent" else "${emails.size} invitations sent", tone = CfTone.Success)
}

fun Store.removeMember(member: Member) {
    scope.launch {
        members.removeWithUndo(
            setOf(member.id),
            title = if (member.invited) "Invitation for ${member.email} withdrawn" else "${member.name} removed",
            failure = "${member.name} was not removed",
            remove = { deleteMember(member.id) },
            restore = { restoreMember(it.single()) },
        )
    }
}

fun Store.changeAccess(role: Role, permissions: Set<Permission>) {
    val access = Access(role, permissions)
    scope.launch { this@changeAccess.access.change(setOf(access.id), "The access did not change", { access }) { setAccess(access) } }
}

/* Incidents and notifications */

fun Store.setIncidentStatus(incident: Incident, status: IncidentStatus, text: String, time: Long) {
    scope.launch {
        incidents.change(
            setOf(incident.id),
            "The incident did not change",
            { it.copy(status = status, updates = it.updates + IncidentUpdate(time, text)) },
        ) { updateIncident(incident.id, status, text) }
    }
}

fun Store.markNotificationsRead(ids: Set<String>) {
    scope.launch { notifications.change(ids, "The notifications did not change", { it.copy(read = true) }) { markRead(ids) } }
}
