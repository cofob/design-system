import CofobDesign
import SwiftUI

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
        CfSplitter {
          pane("Notes").cfPaneWidth($notes)
          pane("Text of the note").cfPaneMinWidth()
        }
        .frame(height: 160)
      }
      Example("Below each other") {
        CfSplitter(.vertical) {
          pane("Query").cfPaneHeight($query)
          pane("Result").cfPaneMinHeight()
        }
        .frame(height: 224)
      }
      Example("Smallest and largest sizes") {
        CfSplitter {
          pane("Folders").cfPaneWidth($folders, in: 100...240)
          pane("Messages").cfPaneMinWidth(120)
          pane("Message").cfPaneWidth($message, in: 128...384)
        }
        .frame(height: 160)
      }
      Example("Saved sizes") {
        CfSplitter {
          pane("Outline").cfPaneWidth($outline)
          pane("Page").cfPaneMinWidth()
        }
        .frame(height: 160)
        Text("Saved: \(outline, format: .number.precision(.fractionLength(0)))")
      }
      Example("Controlled") {
        CfSplitter {
          pane("Chats").cfPaneWidth($chats)
          pane("Chat").cfPaneMinWidth(72)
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
        CfSplitter {
          pane("Drawing").cfPaneMinWidth()
          CfSplitter(.vertical) {
            CfPanel("Layers") { Text("Background, Logo") }.frame(minHeight: 60)
            CfPanel("Colors") { Text("Blue, Gray") }.frame(minHeight: 60)
          }
          .cfPaneWidth($tools)
        }
        .frame(height: 288)
      }
    }
  }

  private func pane(_ title: LocalizedStringResource) -> some View {
    CfPanel { Text(title) }.cfPaneLabel(title)
  }
}
