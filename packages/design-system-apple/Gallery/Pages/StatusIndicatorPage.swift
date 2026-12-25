import CofobDesign
import SwiftUI

struct StatusIndicatorPage: View {
  struct Service: Identifiable {
    let name: String
    let tone: CfTone
    let status: LocalizedStringResource
    var id: String { name }
  }

  private let services = [
    Service(name: "Website", tone: .success, status: "Operational"),
    Service(name: "API", tone: .warning, status: "Slow responses"),
    Service(name: "Email", tone: .danger, status: "Down"),
  ]

  var body: some View {
    Examples {
      Example("Basic") {
        CfStatusIndicator("Operational", tone: .success)
      }
      Example("Tones") {
        VStack(alignment: .leading, spacing: 8) {
          CfStatusIndicator("Paused", tone: .neutral)
          CfStatusIndicator("Selected", tone: .accent)
          CfStatusIndicator("Maintenance", tone: .info)
          CfStatusIndicator("Operational", tone: .success)
          CfStatusIndicator("Degraded", tone: .warning)
          CfStatusIndicator("Down", tone: .danger)
        }
      }
      Example("Animated") {
        CfStatusIndicator("Live", tone: .danger, animated: true)
      }
      Example("In a table") {
        Table(services) {
          TableColumn("Service") { service in
            CfTableTitle(service.name) {
              LabeledContent("Status") { CfStatusIndicator(service.status, tone: service.tone) }
            }
          }
          TableColumn("Status") { service in CfStatusIndicator(service.status, tone: service.tone) }
        }
        .cfTable("Services", rows: services.count)
      }
    }
  }
}
