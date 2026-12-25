import CofobDesign
import SwiftUI

struct ToggleGroupPage: View {
  @State private var period: String? = "week"
  @State private var format: Set = ["bold"]
  @State private var tool: String? = "move"
  @State private var tags: Set = ["bug", "docs"]
  @State private var column: String? = "size"
  @State private var channel: String? = "email"

  private let issues = [("Login fails", "bug"), ("Dark theme", "feature"), ("Install guide", "docs")]

  var body: some View {
    Examples {
      Example("Basic") {
        CfToggleGroup(
          "Period", selection: $period,
          options: [
            CfOption("Today", value: "day"), CfOption("This week", value: "week"),
            CfOption("This month", value: "month"),
          ])
      }
      Example("Icon toolbar") {
        CfToggleGroup(
          "Text format", selection: $format,
          options: [
            CfOption("Bold", value: "bold", systemImage: "bold"),
            CfOption("Italic", value: "italic", systemImage: "italic"),
            CfOption("Underline", value: "underline", systemImage: "underline"),
          ], iconOnly: true)
      }
      Example("Tooltips and shortcuts") {
        CfToggleGroup(
          "Tool", selection: $tool,
          options: [
            CfOption(
              "Move", value: "move", systemImage: "arrow.up.and.down.and.arrow.left.and.right",
              help: "Move (W)"),
            CfOption("Rotate", value: "rotate", systemImage: "arrow.clockwise", help: "Rotate (E)"),
          ], iconOnly: true)
      }
      Example("Filter") {
        VStack(alignment: .leading, spacing: 8) {
          CfToggleGroup(
            "Tags", selection: $tags,
            options: [
              CfOption("Bugs", value: "bug"), CfOption("Features", value: "feature"),
              CfOption("Docs", value: "docs"),
            ])
          Text(
            verbatim: issues.filter { tags.isEmpty || tags.contains($0.1) }.map(\.0).joined(separator: ", ")
          ).cfText()
        }
      }
      Example("Sizes") {
        VStack(alignment: .leading, spacing: 8) {
          CfToggleGroup("Extra small columns", selection: $column, options: columns, size: .xs)
          CfToggleGroup("Small columns", selection: $column, options: columns, size: .sm)
          CfToggleGroup("Medium columns", selection: $column, options: columns)
          CfToggleGroup("Large columns", selection: $column, options: columns, size: .lg)
        }
      }
      Example("Disabled") {
        VStack(alignment: .leading, spacing: 8) {
          CfToggleGroup(
            "Channels", selection: $channel,
            options: [
              CfOption("Email", value: "email"), CfOption("SMS", value: "sms", isDisabled: true),
              CfOption("Push", value: "push"),
            ])
          CfToggleGroup(
            "Locked channels", selection: $channel,
            options: [CfOption("Email", value: "email"), CfOption("Push", value: "push")]
          )
          .disabled(true)
        }
      }
    }
  }

  private var columns: [CfOption<String>] {
    [CfOption("Size", value: "size"), CfOption("Date", value: "date")]
  }
}
