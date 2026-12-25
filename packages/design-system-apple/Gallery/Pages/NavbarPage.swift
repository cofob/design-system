import CofobDesign
import SwiftUI

/// The toolbar of the window or the navigation bar of the screen. The OS moves items that do not fit into a menu.
struct NavbarPage: View {
  @State private var page = "Blog"
  @AppStorage("colorMode") private var colorMode = CfColorMode.system

  var body: some View {
    Examples {
      Example("Basic") {
        Text("The links are in the toolbar. Current page: \(page)").cfText()
      }
    }
    .toolbar {
      ToolbarItem(placement: .principal) {
        Picker("Pages", selection: $page) {
          ForEach(["Blog", "Projects", "About"], id: \.self) { Text($0) }
        }
        .pickerStyle(.segmented)
        .fixedSize()
      }
      ToolbarItem(placement: .primaryAction) { CfThemeToggle($colorMode) }
    }
  }
}
