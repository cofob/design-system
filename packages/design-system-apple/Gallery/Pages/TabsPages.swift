import CofobDesign
import SwiftUI

struct TabsPage: View {
  private let steps = [
    "Install the packages", "Check the types", "Build the styles", "Build the pages", "Run the tests",
    "Upload the files", "Clear the cache", "Send the report",
  ]
  private let names = ["Ada", "Grace", "Linus", "Margaret", "Tim"]

  @State private var build = "summary"
  @State private var plan = "year"
  @State private var period = "day"
  @State private var manager = "npm"
  @State private var report = "traffic"
  @State private var settings = "profile"
  @State private var release = "steps"
  @State private var contacts = "contacts"
  @State private var query = ""
  @State private var channel = "stable"

  var body: some View {
    Examples {
      Example("Basic") {
        CfTabs("Build report", selection: $build) {
          CfTab("Summary", value: "summary") { Text("The build took 42 seconds.") }
          CfTab("Logs", value: "logs") { Text("No warnings in the last build.") }
          CfTab("Artifacts", value: "artifacts") { Text("One archive, 3.1 MB.") }
        }
      }
      Example("Default and disabled tabs") {
        CfTabs("Billing", selection: $plan) {
          CfTab("Monthly", value: "month") { Text("12 EUR each month.") }
          CfTab("Yearly", value: "year") { Text("120 EUR each year.") }
          CfTab("Team", value: "team", isDisabled: true) { Text("Not available yet.") }
        }
      }
      Example("Controlled") {
        CfTabs("Visits", selection: $period) {
          CfTab("Day", value: "day") { Text("120 visits.") }
          CfTab("Week", value: "week") { Text("940 visits.") }
        }
        Text("Selected: \(period)")
      }
      Example("Same selection in several tabs") {
        CfTabs("Install", selection: $manager) {
          CfTab("npm", value: "npm") { Text("npm install sharp") }
          CfTab("pnpm", value: "pnpm") { Text("pnpm add sharp") }
        }
        CfTabs("Build", selection: $manager) {
          CfTab("npm", value: "npm") { Text("npm run build") }
          CfTab("pnpm", value: "pnpm") { Text("pnpm build") }
        }
      }
      Example("Manual activation") {
        CfTabs("Reports", selection: $report, activation: .manual) {
          CfTab("Traffic", value: "traffic") { Text("8,400 requests.") }
          CfTab("Errors", value: "errors") { Text("12 failed requests.") }
        }
      }
      Example("Vertical") {
        CfTabs("Settings", selection: $settings, orientation: .vertical) {
          CfTab("Profile", value: "profile") { Text("Your name and photo.") }
          CfTab("Security", value: "security") { Text("Your password and sessions.") }
        }
      }
      Example("Fixed height") {
        CfTabs("Release", selection: $release, scrollable: true) {
          CfTab("Steps", value: "steps") {
            ForEach(Array(steps.enumerated()), id: \.offset) { index, step in Text("\(index + 1). \(step)") }
          }
          CfTab("Result", value: "result") { Text("All steps passed.") }
        }
        .exampleHeight(192, touch: 208)
      }
      Example("Full height") {
        CfTabs("Address book", selection: $contacts, fullHeight: true) {
          CfTab("Contacts", value: "contacts") {
            CfPanel {
              CfList(variant: .plain) {
                ForEach(found, id: \.self) { CfListRow(Text(verbatim: $0)) }
              }
            } toolbar: {
              CfSearchField("Search contacts", text: $query, size: .sm)
            }
          }
          CfTab("Groups", value: "groups") { Text("No groups.").padding(.top, 20) }
        }
        .exampleHeight(240, touch: 320)
      }
      Example("Rich content") {
        CfTabs("Releases", selection: $channel) {
          CfTab("Stable", value: "stable") {
            CfInline(gap: .sm) {
              Text("Version 2.4")
              CfBadge("Supported", tone: .success)
            }
          }
          CfTab("Beta", value: "beta") {
            Link("Read the beta notes", destination: .example.appending(path: "beta")).buttonStyle(.cfLink())
          }
        }
      }
    }
  }

  private var found: [String] {
    names.filter { query.isEmpty || $0.localizedStandardContains(query) }
  }
}

struct TabNavPage: View {
  @State private var project = "Overview"
  @State private var account = "Exports"

  var body: some View {
    Examples {
      Example("Basic") {
        CfTabNav("Project", selection: $project, options: options(["Overview", "Issues", "Settings"]))
      }
      Example("Many links") {
        CfTabNav(
          "Account", selection: $account,
          options: options([
            "Profile", "Security", "Notifications", "Appearance", "Languages", "Connections", "Developers",
            "Billing", "Invoices", "Members", "Exports", "Audit log",
          ]))
      }
    }
  }

  private func options(_ names: [String]) -> [CfOption<String>] {
    names.map { CfOption("\($0)", value: $0) }
  }
}
