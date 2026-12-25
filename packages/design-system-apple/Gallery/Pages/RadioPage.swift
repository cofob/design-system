import CofobDesign
import SwiftUI

struct RadioPage: View {
  @State private var format = "csv"
  @State private var view = "day"
  @State private var billing = "monthly"
  @State private var size = CfControlSize.md

  var body: some View {
    Examples {
      Example("Basic") {
        CfRadioGroup(
          "Export format", selection: $format,
          options: [
            CfOption("CSV", value: "csv"),
            CfOption("JSON", value: "json", description: "Keeps nested data."),
          ])
      }
      Example("Controlled") {
        CfInline {
          CfRadioGroup(
            "Calendar view", selection: $view,
            options: [CfOption("Day", value: "day"), CfOption("Week", value: "week")], axis: .horizontal,
            labelHidden: true)
          Text("View: \(view)").foregroundStyle(.cf(\.textMuted))
        }
      }
      Example("Badge in the label") {
        CfRadioGroup("Billing", selection: $billing, labelHidden: true) {
          Text("Monthly").tag("monthly")
          HStack {
            Text("Yearly")
            CfBadge("Save 20%", tone: .success)
          }
          .tag("yearly")
        }
      }
      Example("Sizes") {
        CfInline(gap: .lg) {
          CfRadioGroup(
            "Small size", selection: $size, options: [CfOption("Small", value: .sm)], size: .sm,
            labelHidden: true)
          CfRadioGroup(
            "Medium size", selection: $size, options: [CfOption("Medium", value: .md)], size: .md,
            labelHidden: true)
          CfRadioGroup(
            "Large size", selection: $size, options: [CfOption("Large", value: .lg)], size: .lg,
            labelHidden: true)
        }
      }
    }
  }
}
