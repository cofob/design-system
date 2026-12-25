package dev.cofob.examples.admin.components

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.key
import dev.cofob.design.CfBadge
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfDisclosure
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfSize
import dev.cofob.design.CfTimeline
import dev.cofob.design.CfTimelineItem
import dev.cofob.design.CfTone
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.clock
import dev.cofob.examples.admin.data.Incident
import dev.cofob.examples.admin.data.IncidentStatus
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.store.setIncidentStatus

private val IncidentStatus.tone: CfTone
    get() = when (this) {
        IncidentStatus.Open -> CfTone.Danger
        IncidentStatus.Acknowledged -> CfTone.Warning
        IncidentStatus.Resolved -> CfTone.Success
    }

@Composable
fun Incidents(app: App, incidents: List<Incident>) {
    if (incidents.isEmpty()) return CfEmptyState("No incidents")
    Column {
        for (incident in incidents.sortedWith(compareBy<Incident> { it.status }.thenByDescending { it.startedAt })) {
            key(incident.id) {
                CfDisclosure(incident.title, trailing = { CfBadge(incident.status.label, tone = incident.status.tone, size = CfSize.Sm) }) {
                    IncidentDetails(app, incident)
                }
            }
        }
    }
}

@Composable
private fun IncidentDetails(app: App, incident: Incident) = Stack {
    val format = LocalFormat.current
    fun set(status: IncidentStatus, text: String) = app.store.setIncidentStatus(incident, status, text, clock.millis())
    CfTimeline(incident.updates.map { CfTimelineItem(it.text, format.dateTime(it.time)) })
    Inline {
        if (incident.status == IncidentStatus.Open) {
            CfButton({ set(IncidentStatus.Acknowledged, "Ines Varga works on it.") }, size = CfSize.Sm) { Text("Acknowledge") }
        }
        if (incident.status != IncidentStatus.Resolved) {
            CfButton({ set(IncidentStatus.Resolved, "Closed by Ines Varga.") }, variant = CfButtonVariant.Secondary, size = CfSize.Sm) { Text("Resolve") }
        }
        CfButton({ app.navigator.openService(incident.serviceId) }, variant = CfButtonVariant.Ghost, size = CfSize.Sm) {
            Text("Open ${incident.serviceId}")
        }
    }
}
