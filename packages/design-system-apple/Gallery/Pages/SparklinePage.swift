import CofobDesign
import SwiftUI

struct SparklinePage: View {
  private struct Views: Identifiable {
    let id: String
    let values: [Double]
  }

  private let pages = [
    Views(id: "Home", values: [20, 24, 22, 30, 36, 41]), Views(id: "Blog", values: [33, 30, 31, 25, 22, 19]),
  ]

  var body: some View {
    Examples {
      Example("Basic") {
        CfSparkline("Requests: up from 12 to 48", values: [12, 18, 15, 22, 19, 28, 34, 31, 42, 48])
      }
      Example("Area and tone") {
        CfSparkline(
          "Errors: up from 2 to 11", values: [2, 3, 2, 5, 4, 9, 14, 11], tone: .danger, area: true)
      }
      Example("Fixed range") {
        CfSparkline(
          "CPU load: steady at 43%", values: [41, 43, 42, 44, 43, 42, 45, 43], min: 0, max: 100, area: true)
      }
      Example("Gaps") {
        CfSparkline(
          "Temperature: 18 to 24 °C, with missing values",
          values: [18, 19, 21, nil, nil, 24, nil, 23, 22, 20])
      }
      Example("In a table") {
        Table(pages) {
          TableColumn("Page") { page in
            CfTableTitle(page.id) {
              LabeledContent("Views") { views(page) }
              LabeledContent("This week") { line(page) }
            }
          }
          TableColumn("Views") { page in views(page) }
          TableColumn("This week") { page in line(page) }
        }
        .cfTable("Page views", rows: pages.count)
      }
    }
  }

  private func views(_ page: Views) -> some View { Text(page.values.last ?? 0, format: .number) }

  private func line(_ page: Views) -> some View {
    CfSparkline(
      "From \(page.values.first ?? 0, format: .number) to \(page.values.last ?? 0, format: .number)",
      values: page.values
    )
    .frame(width: 96)
  }
}
