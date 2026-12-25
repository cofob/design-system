import CofobDesign
import SwiftUI

/// The sidebar of a `NavigationSplitView`, like the one of the gallery. Here it has a fixed size.
struct SidebarPage: View {
  @State private var page: String? = "Components"
  @State private var area: String? = "Overview"
  @State private var guide: String? = "Themes"
  @State private var section: String? = "Posts"
  @State private var showsGuides = true
  @State private var showsReference = false

  var body: some View {
    Examples {
      Example("Basic") {
        List(["Components", "Foundations", "Installation"], id: \.self, selection: $page) { Text($0) }
          .modifier(Frame(height: 120, touch: 200))
      }
      Example("Icons and badges") {
        List(selection: $area) {
          Label("Overview", systemImage: "house").tag("Overview")
          Label("Inbox", systemImage: "tray").badge(12).tag("Inbox")
          Label("Members", systemImage: "person.2").tag("Members")
        }
        .accessibilityLabel("Team")
        .modifier(Frame(height: 120, touch: 200))
      }
      Example("Collapsible groups") {
        List(selection: $guide) {
          Section("Start") { Text("Setup").tag("Setup") }
          Section("Guides", isExpanded: $showsGuides) {
            Text("Themes").tag("Themes")
            Text("Forms").tag("Forms")
          }
          Section("Reference", isExpanded: $showsReference) {
            Text("Tokens").tag("Tokens")
            Text("Types").tag("Types")
          }
        }
        .accessibilityLabel("Documentation")
        .modifier(Frame(height: 260, touch: 400))
      }
      Example("Header and footer") {
        List(["Posts", "Comments"], id: \.self, selection: $section) { Text($0) }
          .accessibilityLabel("Admin")
          .safeAreaInset(edge: .top) {
            Text("Field notes")
              .cfFont(\.fontMd, weight: .bold)
              .frame(maxWidth: .infinity, alignment: .leading)
              .padding([.top, .horizontal], 16)
          }
          .safeAreaInset(edge: .bottom) {
            Link("Log out", destination: .example)
              .buttonStyle(.cfLink())
              .frame(maxWidth: .infinity, alignment: .leading)
              .padding([.bottom, .horizontal], 16)
          }
          .modifier(Frame(height: 200, touch: 260))
      }
    }
  }

  private struct Frame: ViewModifier {
    let height: Double
    let touch: Double

    #if os(macOS)
      private let width = 240.0
    #else
      private let width = 400.0
    #endif

    func body(content: Content) -> some View {
      content.cfSidebarStyle()
        .frame(maxWidth: width)
        .exampleHeight(height, touch: touch)
        .clipShape(.rect(cornerRadius: 8))
    }
  }
}
