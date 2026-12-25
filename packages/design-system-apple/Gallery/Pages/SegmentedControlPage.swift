import CofobDesign
import SwiftUI

struct SegmentedControlPage: View {
  @State private var view = "list"
  @State private var period = "day"
  @State private var plan = "team"
  @State private var region = "eu"
  @State private var alignment = "Left"
  @State private var filter = "all"
  @State private var team = ""
  @State private var billing = "year"

  private let tasks = [("Update the menu", "open"), ("Order chairs", "done")]

  var body: some View {
    Examples {
      Example("Basic") {
        CfSegmentedControl(
          "View", selection: $view,
          options: [
            CfOption("List", value: "list"), CfOption("Board", value: "board"),
            CfOption("Calendar", value: "calendar"),
          ])
      }
      Example("Sizes") {
        VStack(alignment: .leading, spacing: 16) {
          CfSegmentedControl("Small", selection: $period, options: periods, size: .sm)
          CfSegmentedControl("Medium", selection: $period, options: periods)
          CfSegmentedControl("Large", selection: $period, options: periods, size: .lg)
        }
      }
      Example("Disabled") {
        VStack(alignment: .leading, spacing: 16) {
          CfSegmentedControl(
            "Plan", selection: $plan,
            options: [CfOption("Free", value: "free"), CfOption("Team", value: "team")]
          )
          .disabled(true)
          CfSegmentedControl(
            "Region", selection: $region,
            options: [
              CfOption("Europe", value: "eu"), CfOption("America", value: "us"),
              CfOption("Asia", value: "ap", isDisabled: true),
            ])
        }
      }
      Example("Controlled") {
        VStack(alignment: .leading, spacing: 8) {
          CfSegmentedControl(
            "Alignment", selection: $alignment,
            options: [
              CfOption("Left", value: "Left", systemImage: "text.alignleft"),
              CfOption("Center", value: "Center", systemImage: "text.aligncenter"),
              CfOption("Right", value: "Right", systemImage: "text.alignright"),
            ])
          Text("Alignment: \(alignment)").cfText()
        }
      }
      Example("Filter with a hidden label") {
        VStack(alignment: .leading, spacing: 16) {
          CfSegmentedControl(
            "Task status", selection: $filter,
            options: [
              CfOption("All", value: "all"), CfOption("Open", value: "open"), CfOption("Done", value: "done"),
            ], labelHidden: true)
          ForEach(tasks.filter { filter == "all" || $0.1 == filter }, id: \.0) { task in
            Text(verbatim: task.0).cfText()
          }
        }
      }
      Example("In a form") {
        VStack(alignment: .leading, spacing: 16) {
          CfTextField("Team name", text: $team)
          CfSegmentedControl(
            "Billing", selection: $billing,
            options: [CfOption("Monthly", value: "month"), CfOption("Yearly", value: "year")], fullWidth: true
          )
          Button("Continue") {}.buttonStyle(.cf())
        }
      }
    }
  }

  private var periods: [CfOption<String>] {
    [CfOption("Day", value: "day"), CfOption("Week", value: "week")]
  }
}
