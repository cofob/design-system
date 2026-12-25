import CofobDesign
import SwiftUI

/// The root of the app has the theme: `ContentView().cofobTheme(CofobTheme(colorMode: colorMode))`.
struct ThemeProviderPage: View {
  @AppStorage("colorMode") private var colorMode = CfColorMode.system

  var body: some View {
    Examples {
      Example("Basic") {
        CfInline(justify: .between) {
          Text("Appearance")
          CfThemeToggle($colorMode)
        }
      }
      Example("Controlled") {
        CfInline(gap: .sm) {
          CfThemeToggle($colorMode)
          Button("Reset theme") { colorMode = .system }.buttonStyle(.cf(.secondary))
        }
      }
    }
  }
}
