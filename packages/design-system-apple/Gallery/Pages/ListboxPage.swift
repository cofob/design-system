import CofobDesign
import SwiftUI

struct ListboxPage: View {
  @State private var region: Set = ["frankfurt"]
  @State private var reviewers: Set = ["mira"]
  @State private var device: Set = ["laptop"]
  @State private var step: Set = [2]
  @State private var report: Set<String> = []
  @State private var opened = "none"
  @State private var mail: Set = ["ada"]

  private let steps = [
    (4, "Delete lamp", "14:06"), (3, "Change color", "14:05"), (2, "Add lamp", "14:02"),
    (1, "Open scene", "14:00"),
  ]

  var body: some View {
    Examples(maxWidth: 420) {
      Example("Basic") {
        CfListbox(
          "Region", selection: $region,
          items: [
            CfListboxItem("Frankfurt", id: "frankfurt"), CfListboxItem("Paris", id: "paris"),
            CfListboxItem("Tokyo", id: "tokyo"),
          ])
      }
      Example("Several options") {
        CfListbox(
          "Reviewers", selection: $reviewers,
          items: [
            CfListboxItem("Mira", id: "mira"), CfListboxItem("Noor", id: "noor"),
            CfListboxItem("Sam", id: "sam", isDisabled: true), CfListboxItem("Tariq", id: "tariq"),
          ], multiple: true)
        Text("Selected: \(reviewers.isEmpty ? "none" : reviewers.sorted().joined(separator: ", "))")
      }
      Example("Leading content and details") {
        CfListbox(
          "Device", selection: $device,
          items: [
            CfListboxItem("Laptop", id: "laptop", description: "Last backup today"),
            CfListboxItem("Desktop", id: "desktop", description: "Last backup on Monday"),
            CfListboxItem("Phone", id: "phone", description: "No backup"),
          ]
        ) { item in
          Image(systemName: ["laptop": "laptopcomputer", "desktop": "display"][item.id] ?? "iphone")
        } trailing: { item in
          Text(["laptop": "212 GB", "desktop": "1.4 TB"][item.id] ?? "0 GB")
        }
      }
      Example("History") {
        CfListbox(
          "History", selection: $step,
          items: steps.map { CfListboxItem("\($0.1)", id: $0.0, isMuted: $0.0 > step.first ?? 0) }
        ) { _ in
        } trailing: { item in
          Text(steps.first { $0.0 == item.id }?.2 ?? "")
        }
      }
      Example("Open an option") {
        CfListbox(
          "Reports", selection: $report,
          items: [CfListboxItem("January", id: "january"), CfListboxItem("February", id: "february")],
          typeahead: false, onOpen: { opened = $0 })
        Text("Opened: \(opened)")
      }
      Example("Two lines") {
        CfListbox(
          "Mail", selection: $mail,
          items: [
            CfListboxItem(
              "Ada Reyes", id: "ada", description: "The drawings are ready. Can you look at the second page?"),
            CfListboxItem("Noor Haddad", id: "noor", description: "Thank you!"),
          ]
        ) { _ in
          Image(systemName: "person.crop.circle")
        } meta: { item in
          Text(item.id == "ada" ? "09:41" : "Mon")
        } trailing: { item in
          if item.id == "ada" { Text("2") }
        }
      }
    }
  }
}
