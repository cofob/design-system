import CofobDesign
import SwiftUI

struct StatPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfStat("Visitors", value: "\(12480)")
      }
      Example("Unit and description") {
        CfStat("Storage", value: "\(4.2, format: .number)", unit: "GB") { Text("of 10 GB") }
      }
      Example("Trends") {
        CfGrid(columns: 3, minColumnWidth: 160) {
          CfStat("Build time", value: "42 s", trend: CfTrend("6 s", direction: .down, tone: .success)) {
            Text("vs last week")
          }
          CfStat("Error rate", value: "1.8%", trend: CfTrend("0.4%", direction: .up, tone: .danger)) {
            Text("vs last week")
          }
          CfStat("Open issues", value: "14", trend: CfTrend("0", direction: .flat, label: "Unchanged")) {
            Text("vs last week")
          }
        }
      }
      Example("Sizes") {
        CfInline(gap: .lg, align: .end) {
          CfStat("Small", value: "128", size: .sm)
          CfStat("Medium", value: "128", size: .md)
          CfStat("Large", value: "128", size: .lg)
        }
      }
      Example("In cards") {
        CfGrid(columns: 2, minColumnWidth: 160) {
          CfCard {
            CfStat("Notes", value: "312") {
              Link("All notes", destination: .example.appending(path: "notes")).buttonStyle(.cfLink())
            }
          }
          CfCard {
            CfStat("Drafts", value: "7") {
              Link("All drafts", destination: .example.appending(path: "drafts")).buttonStyle(.cfLink())
            }
          }
        }
      }
    }
  }
}
