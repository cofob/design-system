package dev.cofob.examples.admin.server

import dev.cofob.examples.admin.clock
import dev.cofob.examples.admin.data.Access
import dev.cofob.examples.admin.data.Backup
import dev.cofob.examples.admin.data.BackupKind
import dev.cofob.examples.admin.data.Deployment
import dev.cofob.examples.admin.data.DeploymentStatus
import dev.cofob.examples.admin.data.Hour
import dev.cofob.examples.admin.data.IncidentStatus
import dev.cofob.examples.admin.data.IncidentUpdate
import dev.cofob.examples.admin.data.LogLine
import dev.cofob.examples.admin.data.MEMORY_LIMIT
import dev.cofob.examples.admin.data.Member
import dev.cofob.examples.admin.data.NewService
import dev.cofob.examples.admin.data.Notification
import dev.cofob.examples.admin.data.NotificationKind
import dev.cofob.examples.admin.data.Restore
import dev.cofob.examples.admin.data.Role
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.ServiceSettings
import dev.cofob.examples.admin.data.ServiceStatus
import dev.cofob.examples.admin.data.ServiceType
import dev.cofob.examples.admin.data.UptimeDay
import dev.cofob.examples.admin.data.Variable
import dev.cofob.examples.admin.pages.service.Deployments
import dev.cofob.examples.admin.store.cancelDeployment
import dev.cofob.examples.admin.store.createBackup
import dev.cofob.examples.admin.store.createService
import dev.cofob.examples.admin.store.deleteBackup
import dev.cofob.examples.admin.store.deleteServiceWithBackups
import dev.cofob.examples.admin.store.deleteServices
import dev.cofob.examples.admin.store.startDeployment
import dev.cofob.examples.admin.store.startRestore
import dev.cofob.examples.admin.store.updateMember
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.time.Clock

private const val LINE_DELAY = 260L
private const val RESTORE_DELAY = 350L
private val serviceName = Regex("[a-z][a-z0-9-]{1,29}")
private val repositoryName = Regex("[\\w.-]+(/[\\w.-]+)+")
private val branchName = Regex("[\\w./-]+")

/** The server of the example. It runs in the app, so the changes are gone after the process ends. */
class Server(private val scope: CoroutineScope, private val clock: Clock) {
    private val db = Database(clock.millis())
    private var nextId = 1

    val services: List<Service> get() = db.services.all
    val deployments: List<Deployment> get() = db.deployments.all
    val members: List<Member> get() = db.members.all
    val access: List<Access> get() = db.access.all
    val backups: List<Backup> get() = db.backups.all
    val incidents get() = db.incidents.all
    val notifications: List<Notification> get() = db.notifications.all

    private fun notify(kind: NotificationKind, title: String, serviceId: String, version: Int? = null) {
        db.notifications.put(listOf(Notification("new-${nextId++}", kind, title, serviceId, clock.millis(), version = version)))
    }

    /* Services */

    fun createService(input: NewService): Service {
        val errors = buildMap {
            if (!serviceName.matches(input.id)) {
                put("id", "Use 2 to 30 lowercase letters, digits, and hyphens. Start with a letter.")
            } else if (input.id in db.services) {
                put("id", "${input.id} exists already.")
            }
            if (!repositoryName.matches(input.repository)) {
                put("repository", "Enter a repository such as git.example.com/platform/shop.")
            }
        }
        if (errors.isNotEmpty()) throw ApiError("The service has errors.", errors)

        val now = clock.millis()
        val service = Service(
            id = input.id,
            type = input.type,
            region = input.region,
            repository = input.repository,
            status = ServiceStatus.Stopped,
            description = "",
            branch = "main",
            autoDeploy = true,
            instances = 1,
            memory = 256,
            healthPath = if (input.type == ServiceType.Web) "/healthz" else "",
            version = 0,
            deployedAt = now,
            latency = 0,
            hours = List(168) { Hour(now / HOUR * HOUR - (167 - it) * HOUR, 0, 0) },
            uptime = List(90) { UptimeDay(now / DAY * DAY - (89 - it) * DAY, 0) },
        )
        db.services.put(listOf(service))
        db.variables[service.id] = listOf(Variable("database-url", "DATABASE_URL", "postgres://db.internal/new", secret = true))
        return service
    }

    fun setServiceStatus(ids: Set<String>, status: ServiceStatus) = ids.forEach { id ->
        db.services.update(id) { it.copy(status = status) }
    }

    fun updateService(id: String, settings: ServiceSettings): Service {
        val used = services.filter { it.id != id }.sumOf { it.instances * it.memory }
        val errors = buildMap {
            if (!branchName.matches(settings.branch)) put("branch", "Enter a branch without spaces.")
            if (settings.healthPath.isNotEmpty() && !settings.healthPath.startsWith("/")) {
                put("healthPath", "Start the path with a slash.")
            }
            if (used + settings.instances * settings.memory > MEMORY_LIMIT) {
                val free = (MEMORY_LIMIT - used) / settings.memory
                put("instances", "Only $free instances of this size fit in the memory quota.")
            }
        }
        if (errors.isNotEmpty()) throw ApiError("The settings have errors.", errors)
        return db.services.update(id) {
            it.copy(
                description = settings.description,
                branch = settings.branch,
                healthPath = settings.healthPath,
                instances = settings.instances,
                memory = settings.memory,
                autoDeploy = settings.autoDeploy,
            )
        }
    }

    fun deleteServices(ids: Set<String>) = db.services.remove(ids)

    fun deleteServiceWithBackups(id: String) {
        db.services.remove(listOf(id))
        db.backups.remove(backups.filter { it.serviceId == id }.map { it.id })
    }

    fun restoreServices(services: List<Service>) = db.services.put(services)

    fun getLog(serviceId: String, after: Long?): List<LogLine> = readLog(db.services[serviceId], after, clock.millis())

    fun getVariables(serviceId: String): List<Variable> = db.variables[serviceId].orEmpty()

    fun setVariables(serviceId: String, variables: List<Variable>) {
        db.variables[serviceId] = variables
    }

    /* Deployments */

    fun getDeployment(id: String): Deployment = db.deployments[id]

    fun startDeployment(serviceId: String, rollbackTo: Int?): Deployment {
        val service = db.services[serviceId]
        val history = deployments.filter { it.serviceId == serviceId }
        if (history.any { it.status == DeploymentStatus.Running }) throw ApiError("Another deployment of $serviceId runs.")
        val version = maxOf(service.version, history.maxOfOrNull { it.version } ?: 0) + 1
        val plan = createSteps(service, version, rollback = rollbackTo != null)
        val deployment = Deployment(
            serviceId = serviceId,
            version = version,
            rollbackTo = rollbackTo,
            commit = history.find { it.version == rollbackTo }?.commit ?: (0x4f3a21c + version * 7919).toString(16),
            message = if (rollbackTo == null) "Deploy the last commit" else "Go back to version $rollbackTo",
            memberId = CURRENT_MEMBER,
            status = DeploymentStatus.Running,
            startedAt = clock.millis(),
            steps = plan.map { it.copy(output = emptyList()) },
            step = 0,
        )
        db.deployments.put(listOf(deployment))
        val hasDatabase = getVariables(serviceId).any { it.key == "DATABASE_URL" && it.value.isNotEmpty() }
        val outputs = plan.map { it.output }
        scope.launch { run(deployment.id, if (hasDatabase) outputs else outputs.dropLast(1) + listOf(missingDatabase), hasDatabase) }
        return deployment
    }

    /** Runs the steps like a build machine. The app only asks for the result. */
    private suspend fun run(id: String, outputs: List<List<String>>, succeeds: Boolean) {
        outputs.forEachIndexed { index, lines ->
            for (line in lines) {
                delay(LINE_DELAY)
                if (getDeployment(id).status != DeploymentStatus.Running) return
                db.deployments.update(id) { deployment ->
                    val steps = deployment.steps.mapIndexed { i, step -> if (i == index) step.copy(output = step.output + line) else step }
                    deployment.copy(steps = steps, step = index)
                }
            }
        }
        delay(LINE_DELAY)
        if (getDeployment(id).status == DeploymentStatus.Running) finish(id, succeeds)
    }

    private fun finish(id: String, succeeded: Boolean) {
        val now = clock.millis()
        val status = if (succeeded) DeploymentStatus.Succeeded else DeploymentStatus.Failed
        val (serviceId, version) = db.deployments.update(id) { it.copy(status = status, finishedAt = now) }
        if (succeeded && serviceId in db.services) {
            db.services.update(serviceId) { it.copy(status = ServiceStatus.Running, version = version, deployedAt = now) }
            for (incident in incidents.filter { it.serviceId == serviceId && it.status != IncidentStatus.Resolved }) {
                updateIncident(incident.id, IncidentStatus.Resolved, "Version $version is live.")
            }
        }
        notify(NotificationKind.Deployments, "$serviceId $version ${if (succeeded) "is live" else "failed"}", serviceId, version)
    }

    fun cancelDeployment(id: String): Deployment = db.deployments.update(id) {
        if (it.status == DeploymentStatus.Running) it.copy(status = DeploymentStatus.Canceled, finishedAt = clock.millis()) else it
    }

    /* Members */

    fun setAccess(access: Access) = db.access.put(listOf(access))

    private fun requireOwner(members: List<Member>) {
        if (members.none { it.role == Role.Owner }) throw ApiError("One owner must stay.")
    }

    fun updateMember(member: Member) {
        requireOwner(members.map { if (it.id == member.id) member else it })
        db.members.put(listOf(member))
    }

    fun invite(emails: List<String>, role: Role, serviceIds: Set<String>): List<Member> {
        val taken = emails.filter { email -> members.any { it.email == email } }
        if (taken.isNotEmpty()) {
            throw ApiError("The invitation has errors.", mapOf("emails" to "${taken.joinToString()}: already a member."))
        }
        return emails.map { createInvitation(it, role, serviceIds, clock.millis()) }.also(db.members::put)
    }

    fun deleteMember(id: String) {
        requireOwner(members.filter { it.id != id })
        db.members.remove(listOf(id))
    }

    fun restoreMember(member: Member) = db.members.put(listOf(member))

    /* Backups */

    fun getBackup(id: String): Backup = db.backups[id]

    fun createBackup(serviceId: String, kind: BackupKind, size: Long? = null): Backup {
        val lastSize = backups.find { it.serviceId == serviceId }?.size
        val backup = Backup("$serviceId-new-${nextId++}", serviceId, kind, size ?: lastSize ?: 2_400_000, clock.millis())
        db.backups.put(listOf(backup))
        return backup
    }

    fun deleteBackup(id: String) = db.backups.remove(listOf(id))

    fun undeleteBackup(backup: Backup) = db.backups.put(listOf(backup))

    fun startRestore(id: String, targetId: String): Backup {
        if (db.backups[id].restore != null) throw ApiError("This backup is in use by another restore.")
        val before = db.services[targetId].status
        db.services.update(targetId) { it.copy(status = ServiceStatus.Stopped) }
        val started = db.backups.update(id) { it.copy(restore = Restore(targetId, 0)) }
        scope.launch {
            for (progress in 10..100 step 10) {
                delay(RESTORE_DELAY)
                if (id in db.backups) db.backups.update(id) { it.copy(restore = Restore(targetId, progress).takeIf { progress < 100 }) }
            }
            if (targetId in db.services) db.services.update(targetId) { it.copy(status = before) }
            notify(NotificationKind.Backups, "$targetId is restored", targetId)
        }
        return started
    }

    /* Incidents and notifications */

    fun updateIncident(id: String, status: IncidentStatus, text: String) {
        db.incidents.update(id) { it.copy(status = status, updates = it.updates + IncidentUpdate(clock.millis(), text)) }
    }

    fun markRead(ids: Set<String>) = ids.forEach { id -> db.notifications.update(id) { it.copy(read = true) } }
}
