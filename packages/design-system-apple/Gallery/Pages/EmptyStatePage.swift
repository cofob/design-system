import CofobDesign
import SwiftUI

struct EmptyStatePage: View {
  private let notes = ["Reading list", "Release plan", "Travel"]
  @State private var query = "Invoice"

  var body: some View {
    let results = notes.filter { query.isEmpty || $0.localizedStandardContains(query) }
    Examples {
      Example("Basic") {
        CfEmptyState("No comments", description: "Comments on your notes appear here.")
      }
      Example("Icon and action") {
        CfEmptyState(
          "No posts", systemImage: "doc.text", description: "Posts are private until you publish them."
        ) {
          Button("Create a post") {}.buttonStyle(.cf(size: .sm))
        }
      }
      Example("Additional content") {
        CfEmptyState("No notes", description: Text("Press \(Text("N").cfCode()) to create a note."))
      }
      Example("No search results") {
        VStack(alignment: .leading, spacing: 16) {
          CfTextField("Search notes", text: $query)
          ForEach(results, id: \.self) { Text($0) }
          if results.isEmpty {
            CfEmptyState("No results", description: "No note contains “\(query)”.") {
              Button("Clear search") { query = "" }.buttonStyle(.cf(.secondary, size: .sm))
            }
          }
        }
      }
    }
  }
}
