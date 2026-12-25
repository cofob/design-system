package dev.cofob.examples.admin.components

import androidx.compose.runtime.Composable
import dev.cofob.design.CfStatusIndicator
import dev.cofob.design.CfTone
import dev.cofob.examples.admin.data.DeploymentStatus
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.ServiceStatus
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.store.Store

val DeploymentStatus.tone: CfTone
    get() = when (this) {
        DeploymentStatus.Running -> CfTone.Info
        DeploymentStatus.Succeeded -> CfTone.Success
        DeploymentStatus.Failed -> CfTone.Danger
        DeploymentStatus.Canceled -> CfTone.Neutral
    }

@Composable
fun DeploymentStatusText(status: DeploymentStatus) =
    CfStatusIndicator(status.label, tone = status.tone, animated = status == DeploymentStatus.Running)

/** Status of a service. A running deployment and a running restore come first. */
@Composable
fun ServiceStatusText(store: Store, service: Service) {
    val deploying = store.deployments.items.any { it.serviceId == service.id && it.status == DeploymentStatus.Running }
    val restoring = store.backups.items.any { it.restore?.targetId == service.id }
    when {
        deploying -> CfStatusIndicator("deploying", tone = CfTone.Info, animated = true)

        restoring -> CfStatusIndicator("restoring", tone = CfTone.Info, animated = true)

        else -> {
            val tone = when (service.status) {
                ServiceStatus.Running -> CfTone.Success
                ServiceStatus.Stopped -> CfTone.Neutral
                ServiceStatus.Failed -> CfTone.Danger
            }
            CfStatusIndicator(service.status.label, tone = tone)
        }
    }
}

fun Store.memberName(id: String): String = members.items.find { it.id == id }?.name ?: id
