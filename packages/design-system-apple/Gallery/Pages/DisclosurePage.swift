import CofobDesign
import SwiftUI

struct DisclosurePage: View {
  @State private var showsChanges = true
  @State private var showsLog = false
  @State private var branch = "main"
  @State private var command = "npm run build"

  var body: some View {
    Examples {
      Example("Basic") {
        DisclosureGroup("System requirements") { Text("Node.js 24 and 2 GB of memory.") }
      }
      Example("Open at first") {
        DisclosureGroup("Changes in this version", isExpanded: $showsChanges) {
          Text("Faster search and fewer requests.")
        }
      }
      Example("Without animation") {
        DisclosureGroup("System requirements") { Text("Node.js 24 and 2 GB of memory.") }
          .disclosureGroupStyle(.cf(animates: false))
      }
      Example("Controlled") {
        VStack(alignment: .leading, spacing: 12) {
          Button(showsLog ? "Hide log" : "Show log") { showsLog.toggle() }.buttonStyle(.cf(.secondary))
          DisclosureGroup("Build log", isExpanded: $showsLog) { Text("Built 42 pages in 3 seconds.") }
        }
      }
      Example("In a form") {
        CfForm(onSubmit: {}) { submit in
          CfTextField("Branch", text: $branch)
          DisclosureGroup("Advanced settings") { CfTextField("Build command", text: $command) }
          Button("Deploy", action: submit).buttonStyle(.cf())
        }
      }
    }
    .disclosureGroupStyle(.cf())
  }
}
