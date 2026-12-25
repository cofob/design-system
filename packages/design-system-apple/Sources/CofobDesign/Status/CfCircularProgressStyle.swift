import SwiftUI

/// A ring for a percentage in a small space:
/// `ProgressView("Storage used", value: 64, total: 100).progressViewStyle(.cfCircular())`.
///
/// The label is only for assistive apps. For a wait without a value use `.cfSpinner()`.
public struct CfCircularProgressStyle: ProgressViewStyle {
  let size: CfControlSize
  let showValue: Bool
  let animated: Bool

  public func makeBody(configuration: Configuration) -> some View {
    CfRing(style: self, configuration: configuration)
      .modifier(CfProgressAccessibility(configuration: configuration))
  }
}

extension ProgressViewStyle where Self == CfCircularProgressStyle {
  /// - Parameters:
  ///   - showValue: The percentage, or the text of `currentValueLabel`, in the ring.
  ///   - animated: The ring turns, for a task that runs now. Reduce Motion turns it off.
  public static func cfCircular(
    size: CfControlSize = .md, showValue: Bool = true, animated: Bool = false
  ) -> CfCircularProgressStyle {
    CfCircularProgressStyle(size: size, showValue: showValue, animated: animated)
  }
}

private struct CfRing: View {
  let style: CfCircularProgressStyle
  let configuration: ProgressViewStyleConfiguration

  @Environment(\.cfMetrics) private var metrics
  @ScaledMetric(relativeTo: .caption) private var textScale = 1

  var body: some View {
    let diameter = diameter * min(textScale, 2)
    let line = diameter / 11
    ZStack {
      Circle().strokeBorder(.cf(\.border), lineWidth: line)
      CfRepeating(animation: .linear(duration: 0.9), isActive: style.animated) { isTurned in
        Circle()
          .inset(by: line / 2)
          .trim(from: 0, to: configuration.fractionCompleted ?? 0)
          .stroke(.cf(\.accent), style: StrokeStyle(lineWidth: line, lineCap: .round))
          .rotationEffect(.degrees(-90))
          .cfAnimation(.cfNormal, value: configuration.fractionCompleted)
          .rotationEffect(.degrees(isTurned ? 360 : 0))
      }
      if style.showValue {
        CfProgressValue(configuration: configuration)
          .cfFont(\.fontXs, weight: .semibold)
          .monospacedDigit()
          .foregroundStyle(.cf(\.textStrong))
          .lineLimit(1)
          .minimumScaleFactor(0.6)
          .padding(line * 1.5)
          .dynamicTypeSize(...DynamicTypeSize.accessibility3)
      }
    }
    .frame(width: diameter, height: diameter)
  }

  private var diameter: Double {
    switch style.size {
    case .sm: max(42, 44 * metrics.densityScale)
    case .md: max(50, 56 * metrics.densityScale)
    case .lg: 72 * metrics.densityScale
    }
  }
}
