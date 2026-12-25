package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import dev.cofob.design.CfLink
import dev.cofob.design.CfTimeline
import dev.cofob.design.CfTimelineItem
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page

@Composable
fun TimelineExample() {
    val events = listOf(
        CfTimelineItem("Build started", time = "09:00"),
        CfTimelineItem("Deployed", time = "09:04") { Text("The new version is live.") },
    )
    CfTimeline(events)
}

@Composable
fun TimelineTonesExample() {
    val events = listOf(
        CfTimelineItem("Incident created"),
        CfTimelineItem("Assigned to Alex", tone = CfTone.Accent),
        CfTimelineItem("Cause found", tone = CfTone.Info),
        CfTimelineItem("Slow responses", tone = CfTone.Warning),
        CfTimelineItem("Service down", tone = CfTone.Danger),
        CfTimelineItem("Resolved", tone = CfTone.Success),
    )
    CfTimeline(events)
}

@Composable
fun TimelineMarkersExample() {
    val events = listOf(
        CfTimelineItem("Packed", marker = { Icon(Icons.Package, contentDescription = null) }),
        CfTimelineItem(
            "Sent",
            tone = CfTone.Success,
            toneLabel = "Current step",
            marker = { Icon(Icons.Truck, contentDescription = null) },
        ),
        CfTimelineItem("Delivery", marker = { Text("3") }),
    )
    CfTimeline(events)
}

@Composable
fun TimelineContentExample() {
    val releases = listOf(
        CfTimelineItem("Version 2.0", tone = CfTone.Accent) {
            Column {
                Text("Adds a table component.")
                CfLink("Release notes", onClick = {})
            }
        },
        CfTimelineItem("Version 1.0"),
    )
    CfTimeline(releases)
}

val TimelinePage = Page(
    "Timeline",
    listOf(
        Example("Basic") { TimelineExample() },
        Example("Tones") { TimelineTonesExample() },
        Example("Markers") { TimelineMarkersExample() },
        Example("Other content") { TimelineContentExample() },
    ),
)
