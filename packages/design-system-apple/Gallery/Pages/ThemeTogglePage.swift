import CofobDesign
import SwiftUI

struct ThemeTogglePage: View {
  @AppStorage("colorMode") private var colorMode = CfColorMode.system
  @State private var choice: CfColorMode?

  var body: some View {
    Examples {
      Example("Basic") {
        CfThemeToggle($colorMode)
      }
      Example("Labels") {
        CfThemeToggle($colorMode, labels: [.system: "Automatic", .light: "Day", .dark: "Night"])
      }
      Example("Two themes") {
        CfThemeToggle($colorMode, cycle: [.light, .dark])
      }
      Example("On change") {
        CfInline {
          CfThemeToggle($colorMode)
          Text("Last choice: \(choice?.rawValue ?? "none")")
        }
        .onChange(of: colorMode) { choice = colorMode }
      }
    }
  }
}
