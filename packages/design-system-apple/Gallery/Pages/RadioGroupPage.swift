import CofobDesign
import SwiftUI

struct RadioGroupPage: View {
  @State private var plan = "pro"
  @State private var visibility = "team"
  @State private var units = "metric"
  @State private var contact: String?
  @State private var interval = "daily"
  @State private var deadline = "none"
  @State private var date = Date(timeIntervalSince1970: 1_785_585_600)

  var body: some View {
    Examples {
      Example("Basic") {
        CfRadioGroup(
          "Plan", selection: $plan,
          options: [CfOption("Starter", value: "starter"), CfOption("Pro", value: "pro")])
      }
      Example("Descriptions") {
        CfRadioGroup(
          "Visibility", selection: $visibility,
          options: [
            CfOption("Public", value: "public", description: "Anyone can read it."),
            CfOption("Team", value: "team", description: "Only members can read it."),
            CfOption("Private", value: "private", isDisabled: true),
          ], description: "You can change this later.")
      }
      Example("Horizontal") {
        CfRadioGroup(
          "Units", selection: $units,
          options: [CfOption("Metric", value: "metric"), CfOption("Imperial", value: "imperial")],
          axis: .horizontal)
      }
      Example("With an error") {
        CfRadioGroup(
          "Contact method", selection: $contact,
          options: [CfOption("Email", value: "email"), CfOption("Phone", value: "phone")],
          error: contact == nil ? "Choose a contact method." : nil)
      }
      Example("Disabled") {
        CfRadioGroup(
          "Release channel", selection: .constant("stable"),
          options: [CfOption("Stable", value: "stable"), CfOption("Beta", value: "beta")]
        )
        .disabled(true)
      }
      Example("Controlled") {
        CfRadioGroup(
          "Summary", selection: $interval,
          options: [CfOption("Hourly", value: "hourly"), CfOption("Daily", value: "daily")])
        Text("Interval: \(interval)")
      }
      Example("Custom options") {
        CfRadioGroup("Deadline", selection: $deadline) {
          Text("None").tag("none")
          Text("On a date").tag("date")
          DatePicker("Deadline date", selection: $date, displayedComponents: .date).labelsHidden()
        }
      }
    }
  }
}
