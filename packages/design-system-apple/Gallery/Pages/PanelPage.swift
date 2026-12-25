import CofobDesign
import SwiftUI

struct PanelPage: View {
  @State private var query = ""
  @State private var command = ""

  private let files = [
    "about.md", "blog.md", "contact.md", "index.md", "news.md", "photos.md", "projects.md", "uses.md",
  ]

  var body: some View {
    let found = files.filter { query.isEmpty || $0.localizedStandardContains(query) }
    Examples {
      Example("Basic") {
        CfPanel("Release notes") {
          VStack(alignment: .leading, spacing: 4) {
            Text("The search finds words with typing errors.")
            Text("The export writes one file for each project.")
            Text("The archive keeps deleted projects for 30 days.")
            Text("The settings page loads two times faster.")
          }
        } actions: {
          Button("Edit notes", systemImage: "pencil") {}.buttonStyle(.cfIcon(.ghost, size: .sm))
          Button("Delete notes", systemImage: "trash") {}.buttonStyle(.cfIcon(.ghost, size: .sm))
        }
        .exampleHeight(192, touch: 260)
      }
      Example("List with a search field") {
        CfPanel {
          CfList(variant: .plain) {
            ForEach(found, id: \.self) { CfListRow(Text(verbatim: $0)) }
          }
        } toolbar: {
          CfSearchField("Search pages", text: $query, prompt: "Search pages", size: .sm)
        } footer: {
          CfStatusBar { Text("\(found.count) pages") }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Pages")
        .exampleHeight(224, touch: 620)
      }
      Example("Input at the bottom") {
        CfPanel("Console") {
          VStack(alignment: .leading, spacing: 4) {
            Text("Server started on port 4321.")
            Text("GET /index.html 200")
            Text("GET /styles.css 200")
            Text("GET /photo.webp 404")
          }
        } footer: {
          CfTextField("Command", text: $command, prompt: "Command", size: .sm)
        }
        .exampleHeight(192, touch: 260)
      }
      Example("Content that scrolls itself") {
        CfPanel("Orders", scrollable: false, padded: false) {
          List(1041..<1049, id: \.self) { order in
            CfListRow(Text(verbatim: "\(order)")) { Text("Paid") }
          }
          .cfListStyle()
        }
        .exampleHeight(224, touch: 520)
      }
      Example("Avatar and state") {
        CfPanel("Ada Reyes", description: "Online") {
          Text("The next meeting is on Monday.")
        } leading: {
          Image(systemName: "person.crop.circle.fill")
            .cfFont(\.fontXl)
            .foregroundStyle(.cf(\.textSubtle))
            .accessibilityHidden(true)
        }
        .exampleHeight(160, touch: 180)
      }
    }
  }
}
