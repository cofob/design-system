#if os(macOS)
  import SwiftUI

  /// The decisions that differ between the Mac and touch devices.
  enum CfPlatform {
    static let defaultDensity = CfDensity.compact
    static let hasPointer = true

    @MainActor static func writeClipboard(_ text: String) -> Bool {
      NSPasteboard.general.clearContents()
      return NSPasteboard.general.setString(text, forType: .string)
    }

    /// The only place that reads the sizes of a density step.
    static func metrics(in environment: EnvironmentValues) -> CfMetrics {
      switch environment.cofobTheme.density {
      case .comfortable: .comfortable
      case .compact: .compact
      case .dense: .dense
      }
    }

    /// The size of a window does not change the type.
    static func size(_ size: CfFontSize, in environment: EnvironmentValues) -> Double { size.small }

    static func pointSize(of style: Font.TextStyle) -> Double {
      let native: NSFont.TextStyle =
        switch style {
        case .caption: .caption1
        case .subheadline: .subheadline
        case .title3: .title3
        case .title2: .title2
        case .title: .title1
        case .largeTitle: .largeTitle
        default: .body
        }
      return NSFont.preferredFont(forTextStyle: native).pointSize
    }

    static func spinnerSize(_ size: CfControlSize) -> ControlSize { size == .lg ? .regular : .small }

    /// The size of a stock control.
    static func controlSize(_ size: CfControlSize, density: CfDensity) -> ControlSize {
      let steps: [ControlSize] = [.mini, .small, .regular, .large, .extraLarge]
      let base =
        switch density {
        case .comfortable: 3
        case .compact: 2
        case .dense: 1
        }
      let offset =
        switch size {
        case .sm: -1
        case .md: 0
        case .lg: 1
        }
      return steps[base + offset]
    }
  }
#endif
