import CofobDesign
import SwiftUI

struct SearchFieldPage: View {
  @State private var query = ""
  @State private var orders = "Mira"
  @State private var logs = "status:"
  @State private var filter = ""
  @State private var document = ""
  @State private var submitted = ""
  @State private var sizes = ["", "", ""]

  private var cities: [String] {
    ["Belgrade", "Berlin", "Lisbon"].filter { filter.isEmpty || $0.localizedStandardContains(filter) }
  }

  var body: some View {
    Examples(maxWidth: 360) {
      Example("Basic") {
        CfSearchField("Search", text: $query)
      }
      Example("Placeholder and hint") {
        CfSearchField(
          "Search orders", text: $orders, prompt: "Number or customer", hint: "Press Escape to clear.",
          clearLabel: "Clear order search")
      }
      Example("With an error") {
        CfSearchField("Search logs", text: $logs, error: "Enter a value after the colon.")
      }
      Example("Filter") {
        CfSearchField("Filter cities", text: $filter)
        ForEach(cities, id: \.self) { Text(verbatim: $0) }
      }
      Example("Search on submit") {
        CfSearchField("Search documents", text: $document) { submitted = $0 }
        Text(submitted.isEmpty ? "Press Return to search." : "Results for \(submitted)")
      }
      Example("Sizes") {
        CfSearchField("Small", text: $sizes[0], size: .sm)
        CfSearchField("Medium", text: $sizes[1], size: .md)
        CfSearchField("Large", text: $sizes[2], size: .lg)
      }
    }
  }
}
