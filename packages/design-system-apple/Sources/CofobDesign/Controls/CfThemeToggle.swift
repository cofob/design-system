import SwiftUI

/// A button that changes to the next color mode.
///
/// Keep the color mode in the app, for example `@AppStorage("theme") var mode = CfColorMode.system`, and give it to
/// `cofobTheme`.
public struct CfThemeToggle: View {
  @Binding var colorMode: CfColorMode
  let cycle: [CfColorMode]
  let labels: [CfColorMode: LocalizedStringResource]

  public init(
    _ colorMode: Binding<CfColorMode>, cycle: [CfColorMode] = [.system, .light, .dark],
    labels: [CfColorMode: LocalizedStringResource] = [:]
  ) {
    _colorMode = colorMode
    self.cycle = cycle
    self.labels = labels
  }

  public var body: some View {
    Button {
      let index = cycle.firstIndex(of: colorMode).map { ($0 + 1) % cycle.count } ?? 0
      if cycle.indices.contains(index) { colorMode = cycle[index] }
    } label: {
      Label {
        name
      } icon: {
        Image(systemName: icon)
      }
    }
    .buttonStyle(.cf(.secondary))
    .accessibilityLabel(Text("Theme", bundle: .module))
    .accessibilityValue(name)
  }

  private var name: Text {
    if let label = labels[colorMode] { return Text(label) }
    return switch colorMode {
    case .system: Text("System", bundle: .module)
    case .light: Text("Light", bundle: .module)
    case .dark: Text("Dark", bundle: .module)
    }
  }

  private var icon: String {
    switch colorMode {
    case .system: "circle.lefthalf.filled"
    case .light: "sun.max"
    case .dark: "moon"
    }
  }
}
