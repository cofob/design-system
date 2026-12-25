package dev.cofob.examples.admin.pages.service

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfConfirmDialog
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfLink
import dev.cofob.design.CfList
import dev.cofob.design.CfListItem
import dev.cofob.design.CfSize
import dev.cofob.design.CfStatusIndicator
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.examples.admin.Ago
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.components.DeploymentStatusText
import dev.cofob.examples.admin.components.Loaded
import dev.cofob.examples.admin.components.MutedText
import dev.cofob.examples.admin.components.memberName
import dev.cofob.examples.admin.components.tone
import dev.cofob.examples.admin.data.Deployment
import dev.cofob.examples.admin.data.DeploymentStatus
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.store.startDeployment

@Composable
fun Deployments(app: App, service: Service, modifier: Modifier) {
    var target by remember { mutableStateOf<Deployment?>(null) }
    val wide = LocalWindowInfo.current.containerDpSize.width >= 840.dp
    Loaded("deployments", app.store.deployments) { list ->
        val deployments = list.filter { it.serviceId == service.id }.sortedByDescending { it.version }
        when {
            deployments.isEmpty() -> CfEmptyState("No deployments")
            wide -> DeploymentTable(app, service, deployments, modifier) { target = it }
            else -> DeploymentList(app, service, deployments, modifier)
        }
    }
    target?.let { RollbackDialog(app, service, it) { target = null } }
}

@Composable
private fun DeploymentTable(app: App, service: Service, deployments: List<Deployment>, modifier: Modifier, onRollback: (Deployment) -> Unit) {
    val format = LocalFormat.current
    val running = deployments.any { it.status == DeploymentStatus.Running }
    CfTable(
        deployments,
        listOf(
            CfTableColumn("Version", width = 104.dp) { CfLink("${it.version}", { app.navigator.openDeployment(it) }) },
            CfTableColumn("Status") { DeploymentStatusText(it.status) },
            CfTableColumn("Change", 2.4f) {
                Column {
                    Text(it.message)
                    MutedText("${it.commit}, ${app.store.memberName(it.memberId)}")
                }
            },
            CfTableColumn("Started") { Ago(it.startedAt) },
            CfTableColumn("Duration", numeric = true) { row -> row.finishedAt?.let { Text(format.duration(it - row.startedAt)) } },
            CfTableColumn("Actions") {
                if (it.version == service.version) {
                    Text("Live")
                } else if (it.status == DeploymentStatus.Succeeded) {
                    CfButton(
                        { onRollback(it) },
                        Modifier.semantics { contentDescription = "Roll back to version ${it.version}" },
                        variant = CfButtonVariant.Secondary,
                        size = CfSize.Sm,
                        enabled = !running,
                    ) { Text("Roll back") }
                }
            },
        ),
        "Deployments of ${service.id}",
        modifier,
        key = { it.id },
        minWidth = 832.dp,
        striped = false,
        mutedHeader = true,
    )
}

/** On a phone, the page of a deployment has the button to roll back. */
@Composable
private fun DeploymentList(app: App, service: Service, deployments: List<Deployment>, modifier: Modifier) {
    val format = LocalFormat.current
    CfList(
        deployments.map {
            val state = if (it.version == service.version) "live" else it.status.label
            CfListItem(
                it.id,
                "${it.version}: ${it.message}",
                "$state, ${format.ago(it.startedAt)}, ${app.store.memberName(it.memberId)}",
                trailing = { CfStatusIndicator("", tone = it.status.tone) },
            ) { app.navigator.openDeployment(it) }
        },
        modifier,
        "Deployments of ${service.id}",
    )
}

@Composable
fun RollbackDialog(app: App, service: Service, target: Deployment, onClose: () -> Unit) = CfConfirmDialog(
    onClose,
    { val _ = app.store.startDeployment(service.id, target.version, app.navigator::openDeployment) },
    "Roll back ${service.id} to version ${target.version}?",
    description = "Version ${service.version} stops after the new instances answer. The variables do not change.",
    confirmLabel = "Roll back",
    formatError = { it.message },
)
