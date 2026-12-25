import CofobDesign
import SwiftUI

/// The menus of the app are `Commands` of its scene. The menu "Drawing" is active while this page is visible.
struct MenuBarPage: View {
  @State private var model = Model()

  @Observable @MainActor final class Model {
    var showsGrid = true
    var last: LocalizedStringKey = "none"
  }

  var body: some View {
    Examples {
      Example("Shortcuts, states, and submenus") {
        VStack(alignment: .leading, spacing: 4) {
          Text("Use the menu Drawing of the app.")
          Text("Last command: \(Text(model.last))")
          Text("Grid: \(Text(model.showsGrid ? "on" : "off"))")
        }
        .cfText()
      }
    }
    .focusedSceneValue(model)
  }
}

struct GalleryCommands: Commands {
  @FocusedValue(MenuBarPage.Model.self) private var model

  var body: some Commands {
    SidebarCommands()
    CommandMenu("Drawing") {
      Group {
        Button("Save") { model?.last = "Save" }.keyboardShortcut("s")
        Menu("Export") {
          Button(String("PNG")) { model?.last = "PNG" }
          Button(String("SVG")) { model?.last = "SVG" }
        }
        Divider()
        Toggle(
          "Grid", isOn: Binding(get: { model?.showsGrid ?? false }, set: { model?.showsGrid = $0 }))
      }
      .disabled(model == nil)
    }
  }
}
