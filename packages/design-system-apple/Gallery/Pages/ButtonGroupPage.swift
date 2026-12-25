import CofobDesign
import SwiftUI

struct ButtonGroupPage: View {
  @State private var view = "List"
  @Environment(\.cofobTheme) private var theme

  var body: some View {
    Examples {
      Example("Basic") {
        CfButtonGroup("Draft actions") {
          Button("Publish") {}.buttonStyle(.cf())
          Button("Save draft") {}.buttonStyle(.cf(.secondary))
        }
      }
      Example("Attached") {
        CfButtonGroup("History", attached: true) {
          Button("Undo") {}
          Button("Redo") {}
        }
        .buttonStyle(.cf(.secondary))
      }
      Example("Vertical") {
        CfButtonGroup("Zoom", axis: .vertical, attached: true) {
          Button("Zoom in", systemImage: "plus") {}
          Button("Zoom out", systemImage: "minus") {}
        }
        .buttonStyle(.cfIcon())
      }
      Example("Selection") {
        CfButtonGroup("View", attached: true) {
          ForEach(["List", "Board"], id: \.self) { name in
            Toggle(
              name,
              isOn: Binding {
                view == name
              } set: { _ in
                view = name
              })
          }
        }
        .toggleStyle(.cfButton())
      }
      Example("With a menu") {
        // A stock control group draws a menu as disabled.
        CfButtonGroup("Publish actions", attached: theme.style == .cofob) {
          Button("Publish") {}
          Menu("More") {
            Button("Schedule") {}
            Button("Discard", role: .destructive) {}
          }
          .menuStyle(.cf())
        }
        .buttonStyle(.cf(.secondary))
      }
    }
  }
}
