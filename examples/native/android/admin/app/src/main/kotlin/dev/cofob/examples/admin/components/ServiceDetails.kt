package dev.cofob.examples.admin.components

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfCode
import dev.cofob.design.CfDescription
import dev.cofob.design.CfDescriptionList
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfLink
import dev.cofob.design.CfTimeline
import dev.cofob.design.CfTimelineItem
import dev.cofob.examples.admin.Ago
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.DeploymentKey
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.data.Deployment
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.ServiceType
import dev.cofob.examples.admin.data.label

@Composable
fun ServiceDetails(app: App, service: Service) = Section("Details", description = service.description) {
    val format = LocalFormat.current
    val size = "${format.number(service.instances)} × ${format.memory(service.memory)}"
    CfDescriptionList(
        listOfNotNull(
            CfDescription("Address") { CfCode("https://${service.id}.example.com", copyable = true) }.takeIf { service.type == ServiceType.Web },
            CfDescription("Internal") { CfCode("${service.id}.internal:8080", copyable = true) },
            CfDescription("Repository") { CfCode(service.repository, copyable = true) },
            CfDescription("Branch", service.branch),
            CfDescription("Region", service.region.name),
            CfDescription("Size", size),
            CfDescription("Version") {
                if (service.version == 0) {
                    Text("No version yet")
                } else {
                    Inline {
                        CfLink("${service.version}", { app.navigator.open(DeploymentKey(service.id, service.version)) })
                        Ago(service.deployedAt)
                    }
                }
            },
        ),
        sideBySide = true,
        termWidth = 112.dp,
        divided = true,
    )
}

@Composable
fun RecentDeployments(app: App, service: Service) = Section("Recent deployments") {
    Loaded("deployments", app.store.deployments) { list -> DeploymentTimeline(app, list.filter { it.serviceId == service.id }, limit = 8) }
}

@Composable
fun DeploymentTimeline(app: App, deployments: List<Deployment>, limit: Int, showService: Boolean = false) {
    if (deployments.isEmpty()) return CfEmptyState("No deployments")
    CfTimeline(
        deployments.sortedByDescending { it.startedAt }.take(limit).map { deployment ->
            CfTimelineItem(
                { CfLink(if (showService) "${deployment.serviceId} ${deployment.version}" else "${deployment.version}", { app.navigator.openDeployment(deployment) }) },
                { Ago(deployment.startedAt) },
                deployment.status.tone,
                deployment.status.label,
            ) { Text("${deployment.message}, ${app.store.memberName(deployment.memberId)}") }
        },
    )
}
