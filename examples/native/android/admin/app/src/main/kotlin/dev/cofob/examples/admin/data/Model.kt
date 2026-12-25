package dev.cofob.examples.admin.data

import dev.cofob.examples.admin.components.Incidents
import dev.cofob.examples.admin.pages.members.Members
import dev.cofob.examples.admin.pages.service.Deployments
import dev.cofob.examples.admin.pages.service.Logs
import dev.cofob.examples.admin.pages.service.Variables
import kotlinx.serialization.Serializable

/** An object in a list of the server. */
interface Item {
    val id: String
}

/** The name of a value as a text. */
val Enum<*>.label: String get() = name.lowercase()

enum class ServiceStatus { Running, Stopped, Failed }

enum class ServiceType { Web, Worker, Cron }

enum class Region { Helsinki, Frankfurt, Ashburn, Singapore }

/** Megabytes for one instance. */
val memorySizes = listOf(256, 512, 1024, 2048, 4096)

/** Megabytes that all instances together can use. */
const val MEMORY_LIMIT = 65_536

/** Traffic of one hour. All times are milliseconds. */
data class Hour(val time: Long, val requests: Int, val errors: Int) {
    val errorRate: Double get() = if (requests == 0) 0.0 else errors.toDouble() / requests
}

data class UptimeDay(val time: Long, val downtimeMinutes: Int)

/**
 * @property id the name. It is unique and does not change.
 * @property memory megabytes for each instance.
 * @property latency 95th percentile of the response time in milliseconds.
 * @property hours the last seven days, from the oldest to the newest hour.
 * @property uptime the last 90 days, from the oldest to the newest day.
 */
data class Service(
    override val id: String,
    val type: ServiceType,
    val region: Region,
    val status: ServiceStatus,
    val repository: String,
    val branch: String,
    val description: String,
    val autoDeploy: Boolean,
    val instances: Int,
    val memory: Int,
    val healthPath: String,
    val version: Int,
    val deployedAt: Long,
    val latency: Int,
    val hours: List<Hour>,
    val uptime: List<UptimeDay>,
) : Item

data class NewService(val id: String, val type: ServiceType, val region: Region, val repository: String)

data class ServiceSettings(
    val description: String,
    val branch: String,
    val healthPath: String,
    val instances: Int,
    val memory: Int,
    val autoDeploy: Boolean,
)

enum class DeploymentStatus { Running, Succeeded, Failed, Canceled }

data class DeploymentStep(val label: String, val command: String, val output: List<String>)

/**
 * @property rollbackTo version that a rollback starts again.
 * @property step index of the step that runs, or of the last step that ran.
 */
data class Deployment(
    val serviceId: String,
    val version: Int,
    val commit: String,
    val message: String,
    val memberId: String,
    val status: DeploymentStatus,
    val startedAt: Long,
    val finishedAt: Long? = null,
    val steps: List<DeploymentStep>,
    val step: Int,
    val rollbackTo: Int? = null,
) : Item {
    override val id: String get() = "$serviceId-$version"
}

enum class LogLevel { Debug, Info, Warn, Error }

data class LogLine(val id: Long, val time: Long, val level: LogLevel, val text: String)

data class Variable(val id: String, val key: String, val value: String, val secret: Boolean)

enum class Role { Owner, Admin, Developer, Viewer }

/**
 * @property invited an invitation that nobody accepted yet.
 * @property serviceIds services that the member can open. An empty list means all services.
 */
data class Member(
    override val id: String,
    val name: String,
    val email: String,
    val role: Role,
    val online: Boolean,
    val twoFactor: Boolean,
    val lastActiveAt: Long,
    val invited: Boolean,
    val serviceIds: Set<String>,
) : Item

enum class Permission(val title: String, val description: String) {
    Read("See services", "Status, traffic, and settings"),
    Logs("Read logs", "Live lines and downloads"),
    Deploy("Deploy", "Start, cancel, and roll back"),
    Variables("Change variables", "Secrets too"),
    Delete("Delete services", "With all backups"),
    Backup("Create backups", "By hand and by import"),
    Restore("Restore backups", "Replaces the data of a service"),
    Members("Manage members", "Invitations and roles"),
    Billing("Manage billing", "Payment method and invoices"),
}

/** What a role can do. */
data class Access(val role: Role, val permissions: Set<Permission>) : Item {
    override val id: String get() = role.name
}

enum class BackupKind { Scheduled, Manual, Imported }

/** @property progress from 0 to 100. */
data class Restore(val targetId: String, val progress: Int)

/** @property restore the restore that runs now. */
data class Backup(
    override val id: String,
    val serviceId: String,
    val kind: BackupKind,
    val size: Long,
    val createdAt: Long,
    val restore: Restore? = null,
) : Item

enum class IncidentStatus { Open, Acknowledged, Resolved }

data class IncidentUpdate(val time: Long, val text: String)

data class Incident(
    override val id: String,
    val serviceId: String,
    val title: String,
    val status: IncidentStatus,
    val startedAt: Long,
    val updates: List<IncidentUpdate>,
) : Item

@Serializable
enum class NotificationKind(val description: String) {
    Deployments("A version is live or failed"),
    Backups("Backups and restores are complete"),
    Incidents("A service does not answer"),
}

/** @property version the deployment that the notification opens. Without it, it opens the service, or the backups. */
data class Notification(
    override val id: String,
    val kind: NotificationKind,
    val title: String,
    val serviceId: String?,
    val createdAt: Long,
    val read: Boolean = false,
    val version: Int? = null,
) : Item
