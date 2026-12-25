package dev.cofob.examples.admin.server

import dev.cofob.examples.admin.components.Incidents
import dev.cofob.examples.admin.data.Access
import dev.cofob.examples.admin.data.Backup
import dev.cofob.examples.admin.data.BackupKind
import dev.cofob.examples.admin.data.Deployment
import dev.cofob.examples.admin.data.DeploymentStatus
import dev.cofob.examples.admin.data.Incident
import dev.cofob.examples.admin.data.IncidentStatus
import dev.cofob.examples.admin.data.IncidentUpdate
import dev.cofob.examples.admin.data.Member
import dev.cofob.examples.admin.data.Notification
import dev.cofob.examples.admin.data.NotificationKind
import dev.cofob.examples.admin.data.Permission
import dev.cofob.examples.admin.data.Role
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.ServiceStatus
import dev.cofob.examples.admin.data.ServiceType
import dev.cofob.examples.admin.data.Variable
import dev.cofob.examples.admin.pages.service.Logs
import dev.cofob.examples.admin.pages.service.Variables
import kotlin.math.roundToLong

/** The person who uses the app. */
const val CURRENT_MEMBER = "ines-varga"

private val people = listOf(
    "Ines Varga" to Role.Owner,
    "Tomas Lindqvist" to Role.Owner,
    "Adaeze Obi" to Role.Admin,
    "Pavel Hrubec" to Role.Admin,
    "Mira Castellan" to Role.Developer,
    "Jonas Eklund" to Role.Developer,
    "Yuna Takemori" to Role.Developer,
    "Rafael Quental" to Role.Developer,
    "Sanne Dekhuijzen" to Role.Developer,
    "Oleh Marchuk" to Role.Developer,
    "Lucia Benavent" to Role.Viewer,
    "Kofi Asantewaa" to Role.Viewer,
)

private val messages = listOf(
    "Return 404 for unknown accounts",
    "Update the database driver",
    "Limit uploads to 25 MB",
    "Fix the time zone in exports",
    "Close idle connections after 60 seconds",
    "Add an index for the list by date",
    "Write request IDs to the log",
    "Retry a failed request two times",
    "Remove the old session table",
    "Compress responses larger than 1 kB",
)

private fun slug(name: String) = name.lowercase().replace(' ', '-')

private fun createMembers(random: SeededRandom, now: Long): List<Member> {
    val members = people.mapIndexed { index, (name, role) ->
        Member(
            id = slug(name),
            name = name,
            email = "${slug(name).replace('-', '.')}@example.com",
            role = role,
            online = index == 0 || random.next() < 0.35,
            twoFactor = index == 0 || random.next() < 0.75,
            lastActiveAt = now - if (index == 0) 0 else random.integer(1, 200) * HOUR,
            invited = false,
            serviceIds = if (role == Role.Viewer) setOf("shop", "status", "reports") else emptySet(),
        )
    }
    return members +
        createInvitation("new.colleague@example.com", Role.Developer, emptySet(), now - 2 * DAY) +
        createInvitation("contractor@example.net", Role.Developer, setOf("docs-site"), now - 5 * DAY)
}

fun createInvitation(email: String, role: Role, serviceIds: Set<String>, time: Long) = Member(
    id = email,
    name = email,
    email = email,
    role = role,
    online = false,
    twoFactor = false,
    lastActiveAt = time,
    invited = true,
    serviceIds = serviceIds,
)

private fun createDeployments(random: SeededRandom, services: List<Service>, now: Long): List<Deployment> = services.flatMap { service ->
    // The newest deployment of a failed service did not go live.
    val failing = if (service.status == ServiceStatus.Failed) 1 else 0
    var startedAt = if (failing == 1) now - 6 * HOUR - 5 * MINUTE else service.deployedAt
    List(random.integer(4, 9)) { index ->
        val version = service.version + failing - index
        val failed = version > service.version || version < service.version && random.next() < 0.1
        val steps = createSteps(service, version, rollback = false)
        val deployment = Deployment(
            serviceId = service.id,
            version = version,
            commit = random.hex(7),
            message = random.pick(messages),
            memberId = slug(random.pick(people.take(10)).first),
            status = if (failed) DeploymentStatus.Failed else DeploymentStatus.Succeeded,
            startedAt = startedAt,
            finishedAt = startedAt + random.integer(38, 190) * 1000,
            steps = if (failed) steps.dropLast(1) + steps.last().copy(output = missingDatabase) else steps,
            step = 3,
        )
        if (version > service.version) {
            startedAt = service.deployedAt
        } else {
            startedAt -= random.integer(5, 160) * HOUR + random.integer(0, 59) * MINUTE
        }
        deployment
    }
}

private fun createVariables(random: SeededRandom, service: Service): List<Variable> = listOf(
    Variable("log-level", "LOG_LEVEL", "info", secret = false),
    Variable("public-url", "PUBLIC_URL", "https://${service.id}.example.com", secret = false),
    Variable("session-secret", "SESSION_SECRET", random.hex(32), secret = true),
    Variable("database-url", "DATABASE_URL", "postgres://${service.id}:${random.hex(12)}@db.internal/${service.id}", secret = true),
    Variable("cache-ttl", "CACHE_TTL_SECONDS", random.pick("30", "60", "300"), secret = false),
).filter { it.key != "DATABASE_URL" || service.status != ServiceStatus.Failed }

private fun createBackups(random: SeededRandom, services: List<Service>, now: Long): List<Backup> =
    services.filter { it.type == ServiceType.Web }.flatMap { service ->
        val size = random.integer(4, 900) * 1_000_000L * if (random.next() < 0.2) 9 else 1
        List(3) { index ->
            Backup(
                id = "${service.id}-backup-${3 - index}",
                serviceId = service.id,
                kind = if (index == 1 && random.next() < 0.5) BackupKind.Manual else BackupKind.Scheduled,
                size = (size * (1 - index * 0.013)).roundToLong(),
                createdAt = now - index * DAY - random.integer(60, 360) * MINUTE,
            )
        }
    }

private fun createIncidents(now: Long): List<Incident> {
    val failure = IncidentUpdate(now - 6 * HOUR, "The check failed: DATABASE_URL is not set.")
    return listOf(
        Incident("exports-down", "exports", "exports does not start", IncidentStatus.Open, now - 6 * HOUR, listOf(failure)),
        Incident(
            "ocr-worker-down",
            "ocr-worker",
            "ocr-worker does not start",
            IncidentStatus.Acknowledged,
            now - 6 * HOUR,
            listOf(failure, IncidentUpdate(now - 5 * HOUR, "Pavel Hrubec works on it.")),
        ),
        Incident(
            "search-slow",
            "search",
            "search answers slowly",
            IncidentStatus.Resolved,
            now - 2 * DAY,
            listOf(
                IncidentUpdate(now - 2 * DAY, "The 95th percentile is above 2 seconds."),
                IncidentUpdate(now - 2 * DAY + 41 * MINUTE, "A second instance runs. The time is normal again."),
            ),
        ),
    )
}

private fun createNotifications(now: Long, backupCount: Int) = listOf(
    Notification("n1", NotificationKind.Incidents, "exports does not start", "exports", now - 6 * HOUR),
    Notification("n2", NotificationKind.Incidents, "ocr-worker does not start", "ocr-worker", now - 6 * HOUR),
    Notification("n3", NotificationKind.Backups, "$backupCount scheduled backups are complete", null, now - 9 * HOUR, read = true),
)

private val developerRights = setOf(Permission.Read, Permission.Logs, Permission.Deploy, Permission.Variables, Permission.Backup)

private val access = listOf(
    Access(Role.Owner, Permission.entries.toSet()),
    Access(Role.Admin, Permission.entries.toSet() - Permission.Billing),
    Access(Role.Developer, developerRights),
    Access(Role.Viewer, setOf(Permission.Read)),
)

/** The first data. It is the same at each start, only the times change. */
class Database(now: Long) {
    private val random = SeededRandom(20)
    private val firstServices = createServices(random, now)
    val services = Table(firstServices)
    val deployments = Table(createDeployments(random, firstServices, now))
    val variables = firstServices.associateTo(mutableMapOf()) { it.id to createVariables(random, it) }
    val members = Table(createMembers(random, now))
    val access = Table(dev.cofob.examples.admin.server.access)
    val backups = Table(createBackups(random, firstServices, now))
    val incidents = Table(createIncidents(now))
    val notifications = Table(createNotifications(now, firstServices.count { it.type == ServiceType.Web }))
}
