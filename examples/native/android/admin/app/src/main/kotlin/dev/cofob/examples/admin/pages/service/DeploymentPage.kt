package dev.cofob.examples.admin.pages.service

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAlert
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfCard
import dev.cofob.design.CfDescription
import dev.cofob.design.CfDescriptionList
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfLink
import dev.cofob.design.CfSize
import dev.cofob.design.CfSplit
import dev.cofob.design.CfStep
import dev.cofob.design.CfStepState
import dev.cofob.design.CfStepper
import dev.cofob.design.CfTerminalCodeBlock
import dev.cofob.design.CfTerminalEntry
import dev.cofob.design.CfTone
import dev.cofob.design.CofobTheme
import dev.cofob.examples.admin.Ago
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.DeploymentKey
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.ServiceKey
import dev.cofob.examples.admin.ServiceTab
import dev.cofob.examples.admin.components.DeploymentStatusText
import dev.cofob.examples.admin.components.FormFailure
import dev.cofob.examples.admin.components.Loaded
import dev.cofob.examples.admin.components.Page
import dev.cofob.examples.admin.components.Stack
import dev.cofob.examples.admin.components.memberName
import dev.cofob.examples.admin.components.rememberSubmit
import dev.cofob.examples.admin.data.Deployment
import dev.cofob.examples.admin.data.DeploymentStatus
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.store.cancelDeployment

@Composable
fun DeploymentPage(app: App, key: DeploymentKey) {
    val store = app.store
    val (serviceId, version) = key
    val service = store.services.items.find { it.id == serviceId }
    val deployment = store.deployments.items.find { it.serviceId == serviceId && it.version == version }
    val running = store.deployments.items.any { it.serviceId == serviceId && it.status == DeploymentStatus.Running }
    var asking by rememberSaveable { mutableStateOf(false) }

    Page(
        app,
        "$serviceId $version",
        onBack = app.navigator::back,
        actions = { wide ->
            if (service != null && deployment?.status == DeploymentStatus.Succeeded && version != service.version) {
                CfButton({ asking = true }, variant = CfButtonVariant.Secondary, size = if (wide) CfSize.Md else CfSize.Sm, enabled = !running) {
                    Text("Roll back")
                }
            }
        },
    ) {
        Loaded("deployment", store.deployments) {
            if (deployment == null) {
                CfEmptyState("No deployment with the number $version")
            } else {
                CfSplit({ DeploymentDetails(app, deployment) }, sideWidth = 272.dp) { Progress(app, deployment, service) }
            }
        }
    }
    if (asking && service != null && deployment != null) RollbackDialog(app, service, deployment) { asking = false }
}

@Composable
private fun DeploymentDetails(app: App, deployment: Deployment) = CfCard(Modifier.fillMaxWidth()) {
    val format = LocalFormat.current
    val canceling = rememberSubmit()
    Stack {
        CfDescriptionList(
            listOfNotNull(
                CfDescription("Status") { DeploymentStatusText(deployment.status) },
                CfDescription("Change", deployment.message),
                CfDescription("Commit", deployment.commit),
                CfDescription("Member", app.store.memberName(deployment.memberId)),
                CfDescription("Started") { Ago(deployment.startedAt) },
                deployment.finishedAt?.let { CfDescription("Duration", format.duration(it - deployment.startedAt)) },
            ),
            sideBySide = true,
            termWidth = 96.dp,
        )
        FormFailure("The deployment continues", canceling.error)
        if (deployment.status == DeploymentStatus.Running) {
            CfButton({ canceling.run { app.store.cancelDeployment(deployment.id) } }, variant = CfButtonVariant.Secondary, loading = canceling.pending) {
                Text("Cancel deployment")
            }
        }
    }
}

@Composable
private fun Progress(app: App, deployment: Deployment, service: Service?) = Stack(gap = CofobTheme.metrics.space6) {
    val current = deployment.steps[deployment.step]
    CfStepper(
        deployment.steps.mapIndexed { index, step ->
            val state = when {
                index < deployment.step || deployment.status == DeploymentStatus.Succeeded -> CfStepState.Complete
                index > deployment.step -> CfStepState.Upcoming
                deployment.status == DeploymentStatus.Failed -> CfStepState.Error
                else -> CfStepState.Current
            }
            CfStep(step.label, step.label, state = state)
        },
        current.label,
    )
    if (deployment.status == DeploymentStatus.Failed) {
        CfAlert(title = "${current.label} failed", tone = CfTone.Danger) {
            Text(current.output.first())
            if (service != null) {
                Text("Version ${service.version} did not change.")
                CfLink("Open the variables", { app.navigator.open(ServiceKey(service.id, ServiceTab.Variables)) })
            }
        }
    }
    if (deployment.status == DeploymentStatus.Canceled) CfAlert(title = "Canceled during the step ${current.label}") {}
    CfTerminalCodeBlock(
        deployment.steps.take(deployment.step + 1).map { CfTerminalEntry(it.command, it.output.joinToString("\n").ifEmpty { null }) },
        label = "Output",
    )
}
