import CofobDesign
import SwiftUI

struct TimelinePage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfTimeline("Deployment") {
          CfTimelineItem("Build started", time: Text("09:00"))
          CfTimelineItem("Deployed", time: Text("09:04")) { Text("The new version is live.") }
        }
      }
      Example("Tones") {
        CfTimeline("Incident") {
          CfTimelineItem("Incident created")
          CfTimelineItem("Assigned to Alex", tone: .accent)
          CfTimelineItem("Cause found", tone: .info)
          CfTimelineItem("Slow responses", tone: .warning)
          CfTimelineItem("Service down", tone: .danger)
          CfTimelineItem("Resolved", tone: .success)
        }
      }
      Example("Markers") {
        CfTimeline("Order") {
          CfTimelineItem("Packed", systemImage: "shippingbox")
          CfTimelineItem("Sent", tone: .success, systemImage: "truck.box", toneLabel: "Current step")
          CfTimelineItem("Delivery", marker: "3")
        }
      }
      Example("Custom items") {
        CfTimeline("Releases") {
          CfTimelineItem("Version 2.0", tone: .accent) {
            Text("Adds a table component.")
            Link("Release notes", destination: .example.appending(path: "releases")).buttonStyle(.cfLink())
          }
          CfTimelineItem("Version 1.0")
        }
      }
    }
  }
}
