import SwiftUI

/// A bar for a task that ends at 100%:
///
/// ```swift
/// ProgressView("Storage used", value: 42, total: 100).progressViewStyle(.cf())
/// ProgressView(value: 3, total: 4) {
///   Text("Uploading images")
/// } currentValueLabel: {
///   Text("3 of 4 files")
/// }
/// .progressViewStyle(.cf())
/// ```
///
/// Without a value the bar moves.
public struct CfProgressStyle: ProgressViewStyle {
  let showValue: Bool
  let animated: Bool

  public func makeBody(configuration: Configuration) -> some View {
    CfProgress(style: self, configuration: configuration)
  }
}

extension ProgressViewStyle where Self == CfProgressStyle {
  /// - Parameters:
  ///   - showValue: The percentage, or the text of `currentValueLabel`, next to the label.
  ///   - animated: A pulse, for a task that runs now. Reduce Motion turns it off.
  public static func cf(showValue: Bool = true, animated: Bool = false) -> CfProgressStyle {
    CfProgressStyle(showValue: showValue, animated: animated)
  }
}

private struct CfProgress: View {
  let style: CfProgressStyle
  let configuration: ProgressViewStyleConfiguration

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    VStack(alignment: .leading, spacing: metrics.space2) {
      CfMeterHeader {
        configuration.label
      } value: {
        if style.showValue { CfProgressValue(configuration: configuration) }
      }
      switch theme.style {
      case .system:
        ProgressView(value: configuration.fractionCompleted).progressViewStyle(.linear)
          .tint(CfColor(token: \.accent))
      case .cofob:
        CfBar(fraction: configuration.fractionCompleted, color: \.accent, animated: style.animated)
      }
    }
    .modifier(CfProgressAccessibility(configuration: configuration))
  }
}

/// The text of the app, or the percentage.
struct CfProgressValue: View {
  let configuration: ProgressViewStyleConfiguration

  var body: some View {
    if let label = configuration.currentValueLabel {
      label
    } else if let fraction = configuration.fractionCompleted {
      Text(fraction, format: .percent.precision(.fractionLength(0)))
    }
  }
}

/// One element with the name and the value.
struct CfProgressAccessibility: ViewModifier {
  let configuration: ProgressViewStyleConfiguration

  func body(content: Content) -> some View {
    content.accessibilityRepresentation {
      if configuration.currentValueLabel == nil {
        // The OS has the percentage as the value.
        ProgressView(value: configuration.fractionCompleted) { configuration.label }
      } else {
        ProgressView(value: configuration.fractionCompleted) {
          configuration.label
        } currentValueLabel: {
          configuration.currentValueLabel
        }
      }
    }
  }
}

/// The name and the value above a bar.
struct CfMeterHeader<Label: View, Value: View>: View {
  @ViewBuilder let label: Label
  @ViewBuilder let value: Value

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.dynamicTypeSize) private var textSize

  var body: some View {
    let isLarge = textSize.isAccessibilitySize
    let layout =
      isLarge
      ? AnyLayout(VStackLayout(alignment: .leading, spacing: 0))
      : AnyLayout(HStackLayout(alignment: .firstTextBaseline, spacing: metrics.space3))
    layout {
      label.cfFont(\.fontMd, weight: .semibold).foregroundStyle(.cf(\.textStrong))
      if !isLarge { Spacer(minLength: 0) }
      value.cfFont(\.fontSm).monospacedDigit().foregroundStyle(.cf(\.textMuted))
    }
  }
}

/// The bar of a progress or a meter.
struct CfBar: View {
  /// Without a value the bar moves.
  let fraction: Double?
  let color: CfColor.Token
  var animated = false

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @Environment(\.cfRepeats) private var repeats

  var body: some View {
    GeometryReader { geometry in
      let width = geometry.size.width
      let fill = Capsule().fill(.cf(color))
      if let fraction {
        CfRepeating(animation: .easeInOut(duration: 0.7), autoreverses: true, isActive: animated) { isPale in
          fill
            .frame(width: max(width * min(max(fraction, 0), 1), fraction > 0 ? geometry.size.height : 0))
            .cfAnimation(.cfNormal, value: fraction)
            .opacity(isPale ? 0.58 : 1)
        }
      } else {
        CfRepeating(animation: .easeInOut(duration: 1.6)) { isEnd in
          fill
            .frame(width: width * 0.4)
            .padding(.leading, width * (reduceMotion || !repeats ? 0.3 : isEnd ? 1 : -0.4))
        }
      }
    }
    .frame(height: metrics.space5 / 2)
    .background(.cf(\.border), in: .capsule)
    .clipShape(.capsule)
  }
}
