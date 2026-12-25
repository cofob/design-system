#if os(macOS)
  import CofobDesign
  import SwiftUI

  /// `HSplitView` and `VSplitView` of the Mac. Other apps of the OS have the columns of a `NavigationSplitView`.
  struct SplitterPage: View {
    @State private var notes = 200.0
    @State private var query = 112.0
    @State private var folders = 160.0
    @State private var message = 256.0
    @SceneStorage("outlineWidth") private var outline = 140.0
    @State private var chats = 160.0
    @State private var profile = 160.0
    @State private var tools = 200.0

    var body: some View {
      Examples {
        Example("Basic") {
          HSplitView {
            pane("Notes").cfPaneWidth($notes)
            pane("Text of the note").frame(minWidth: 40, maxWidth: .infinity)
          }
          .frame(height: 160)
        }
        Example("Below each other") {
          VSplitView {
            pane("Query").cfPaneHeight($query)
            pane("Result").frame(minHeight: 40, maxHeight: .infinity)
          }
          .frame(height: 224)
        }
        Example("Smallest and largest sizes") {
          HSplitView {
            pane("Folders").cfPaneWidth($folders, in: 100...240)
            pane("Messages").frame(minWidth: 120, maxWidth: .infinity)
            pane("Message").cfPaneWidth($message, in: 128...384)
          }
          .frame(height: 160)
        }
        Example("Saved sizes") {
          HSplitView {
            pane("Outline").cfPaneWidth($outline)
            pane("Page").frame(minWidth: 40, maxWidth: .infinity)
          }
          .frame(height: 160)
          Text("Saved: \(outline, format: .number.precision(.fractionLength(0)))")
        }
        Example("Controlled") {
          HSplitView {
            pane("Chats").cfPaneWidth($chats)
            pane("Chat").frame(minWidth: 40, maxWidth: .infinity)
            pane("Profile").cfPaneWidth($profile)
          }
          .frame(height: 160)
          Button("Reset sizes") {
            chats = 160
            profile = 160
          }
          .buttonStyle(.cf(.secondary))
        }
        Example("Nested") {
          HSplitView {
            pane("Drawing").frame(minWidth: 40, maxWidth: .infinity)
            VSplitView {
              CfPanel("Layers") { Text("Background, Logo") }.frame(minHeight: 60)
              CfPanel("Colors") { Text("Blue, Gray") }.frame(minHeight: 60)
            }
            .cfPaneWidth($tools)
          }
          .frame(height: 288)
        }
      }
    }

    private func pane(_ title: LocalizedStringKey) -> some View {
      CfPanel { Text(title) }.accessibilityElement(children: .contain).accessibilityLabel(title)
    }
  }

#endif
