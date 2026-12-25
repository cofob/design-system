import CofobDesign
import SwiftUI

struct CheckboxGroupPage: View {
  @State private var channels: Set = ["email"]
  @State private var scopes: Set<String> = []
  @State private var days: Set<String> = []
  @State private var regions: Set<String> = []
  @State private var addons: Set<String> = []
  @State private var columns: Set = ["author", "date"]
  @State private var toppings: Set<String> = []
  @State private var toppingsError: LocalizedStringResource?
  @State private var allergies: Set<String> = []
  @State private var otherAllergies = ""

  var body: some View {
    Examples {
      Example("Basic") {
        CfCheckboxGroup(
          "Notifications", selection: $channels,
          options: [
            CfOption("Email", value: "email"), CfOption("Push", value: "push"), CfOption("SMS", value: "sms"),
          ])
      }
      Example("Descriptions") {
        CfCheckboxGroup(
          "Token access", selection: $scopes,
          options: [
            CfOption("Read", value: "read", description: "List and download files."),
            CfOption("Write", value: "write", description: "Upload and delete files."),
          ], description: "You can change this later.")
      }
      Example("Horizontal") {
        CfCheckboxGroup(
          "Days", selection: $days,
          options: [
            CfOption("Mon", value: "mon"), CfOption("Wed", value: "wed"), CfOption("Fri", value: "fri"),
          ], axis: .horizontal)
      }
      Example("Columns") {
        CfCheckboxGroup(
          "Regions", selection: $regions,
          options: [
            CfOption("Amsterdam", value: "amsterdam"), CfOption("Frankfurt", value: "frankfurt"),
            CfOption("Helsinki", value: "helsinki"), CfOption("Singapore", value: "singapore"),
            CfOption("Sydney", value: "sydney"), CfOption("Tokyo", value: "tokyo"),
          ], minColumnWidth: 128)
      }
      Example("Disabled") {
        CfCheckboxGroup(
          "Export", selection: .constant(["csv"]),
          options: [CfOption("CSV", value: "csv"), CfOption("JSON", value: "json")]
        )
        .disabled(true)
        CfCheckboxGroup(
          "Add-ons", selection: $addons,
          options: [
            CfOption("Backups", value: "backup"), CfOption("Support", value: "support", isDisabled: true),
          ])
      }
      Example("Controlled") {
        CfCheckboxGroup(
          "Columns", selection: $columns,
          options: [
            CfOption("Author", value: "author"), CfOption("Date", value: "date"),
            CfOption("Size", value: "size"),
          ])
        Text("Visible: \(columns.isEmpty ? "none" : columns.sorted().joined(separator: ", "))")
      }
      Example("Validation on submit") {
        CfCheckboxGroup(
          "Toppings", selection: $toppings,
          options: [CfOption("Cheese", value: "cheese"), CfOption("Olives", value: "olives")],
          error: toppingsError)
        Button("Order") { toppingsError = toppings.isEmpty ? "Select at least one topping." : nil }
          .buttonStyle(.cf())
      }
      Example("Custom options") {
        CfCheckboxGroup(
          "Allergies", selection: $allergies,
          options: [CfOption("Nuts", value: "nuts"), CfOption("Milk", value: "milk")]
        ) {
          CfTextField("Other allergies", text: $otherAllergies, prompt: "Other", labelHidden: true)
        }
      }
    }
  }
}
