#if os(iOS)
  import SwiftUI

  /// The decisions that differ between the Mac and touch devices.
  enum CfPlatform {
    static let defaultDensity = CfDensity.comfortable

    /// The only place that reads the sizes of a density step.
    static func metrics(in environment: EnvironmentValues) -> CfMetrics {
      switch environment.cofobTheme.density {
      case .comfortable: .comfortable
      case .compact: .compact
      case .dense: .dense
      }
    }

    static func size(_ size: CfFontSize, in environment: EnvironmentValues) -> Double {
      environment.horizontalSizeClass == .regular ? size.large : size.small
    }

    static func pointSize(of style: Font.TextStyle) -> Double {
      let native: UIFont.TextStyle =
        switch style {
        case .caption: .caption1
        case .subheadline: .subheadline
        case .title3: .title3
        case .title2: .title2
        case .title: .title1
        case .largeTitle: .largeTitle
        default: .body
        }
      let traits = UITraitCollection(preferredContentSizeCategory: .large)
      return UIFont.preferredFont(forTextStyle: native, compatibleWith: traits).pointSize
    }

    /// The size of a stock control.
    static func controlSize(_ size: CfControlSize, density: CfDensity) -> ControlSize {
      switch size {
      case .sm: .small
      case .md: .regular
      case .lg: .large
      }
    }
  }
#endif
