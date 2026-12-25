#if os(iOS)
  import SwiftUI

  /// The decisions that differ between the Mac and touch devices.
  enum CfPlatform {
    static let defaultDensity = CfDensity.comfortable
    static let hasPointer = false
    /// The package draws check boxes and radio buttons with symbols of the OS.
    static let hasStockChoices = false
    static let alignsLabelsToControls = false

    /// A touch has no modifier keys.
    static let stepScale = 1.0

    @MainActor static func writeClipboard(_ text: String) -> Bool {
      UIPasteboard.general.string = text
      return true
    }

    /// The only place that reads the sizes of a density step.
    static func metrics(in environment: EnvironmentValues) -> CfMetrics {
      switch environment.cofobTheme.density {
      case .comfortable: .comfortable
      case .compact: .compact
      case .dense: denseForTouch
      }
    }

    /// The heights that tokens.css has for a coarse pointer.
    private static let denseForTouch: CfMetrics = {
      var metrics = CfMetrics.dense
      metrics.controlHeightXs = 24
      metrics.controlHeightSm = 28
      metrics.controlHeightMd = 32
      metrics.controlHeightLg = 36
      metrics.rowHeightSm = 24
      metrics.rowHeightMd = 28
      metrics.rowHeightLg = 36
      return metrics
    }()

    /// The smallest side of the area that a finger can press.
    static func targetSize(in environment: EnvironmentValues) -> Double {
      let isDense =
        environment.cfDenseTargets && environment.cofobTheme.density == .dense
        && environment.horizontalSizeClass == .regular
      return isDense ? 28 : 44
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

    static func spinnerSize(_ size: CfControlSize) -> ControlSize {
      switch size {
      case .sm: .small
      case .md: .regular
      case .lg: .large
      }
    }

    /// The size of a stock control.
    static func controlSize(_ size: CfControlSize, density: CfDensity) -> ControlSize {
      let steps: [ControlSize] = [.mini, .small, .regular, .large]
      let base = density == .comfortable ? 1 : 0
      let offset =
        switch size {
        case .sm: 0
        case .md: 1
        case .lg: 2
        }
      return steps[base + offset]
    }
  }

  /// A touch drag has no key to cancel it.
  @MainActor final class CfEscapeMonitor {
    init(action: @escaping @MainActor () -> Void) {}
    func stop() {}
  }

  extension View {
    func cfResizePointer() -> some View { self }
    /// The decimal pad has no minus.
    func cfNumberKeyboard() -> some View { keyboardType(.numbersAndPunctuation) }
    /// Not in use, see `hasStockChoices`.
    func cfStockCheckbox() -> some View { self }
    func cfStockRadioGroup(isHorizontal: Bool) -> some View { self }
  }
#endif
