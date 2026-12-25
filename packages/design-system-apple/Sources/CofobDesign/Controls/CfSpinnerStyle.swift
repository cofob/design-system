import SwiftUI

/// A spinner: `ProgressView("Loading comments").progressViewStyle(.cfSpinner())`.
///
/// The label is only for assistive apps. For a visible text put it next to the spinner.
public struct CfSpinnerStyle: ProgressViewStyle {
  let size: CfControlSize

  public func makeBody(configuration: Configuration) -> some View {
    CfSpinnerView(size: size, label: configuration.label)
  }
}

extension ProgressViewStyle where Self == CfSpinnerStyle {
  public static func cfSpinner(size: CfControlSize = .md) -> CfSpinnerStyle { CfSpinnerStyle(size: size) }
}

private struct CfSpinnerView: View {
  let size: CfControlSize
  let label: ProgressViewStyleConfiguration.Label?

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var isTurning = false

  var body: some View {
    spinner.accessibilityRepresentation { ProgressView { label } }
  }

  @ViewBuilder private var spinner: some View {
    if theme.style == .system {
      ProgressView { label }
        .progressViewStyle(.circular)
        .labelsHidden()
        .controlSize(CfPlatform.spinnerSize(size))
    } else {
      let width = size == .lg ? 3.0 : 2
      ZStack {
        Circle().strokeBorder(.cf(\.border), lineWidth: width)
        Circle().inset(by: width / 2).trim(from: 0.625, to: 0.875).stroke(.cf(\.accent), lineWidth: width)
          .rotationEffect(.degrees(isTurning ? 360 : 0))
          .animation(
            reduceMotion ? nil : .linear(duration: 0.7).repeatForever(autoreverses: false), value: isTurning)
      }
      .frame(width: diameter, height: diameter)
      .onAppear { isTurning = true }
    }
  }

  private var diameter: Double {
    switch size {
    case .sm: metrics.icon4
    case .md: metrics.icon5
    case .lg: metrics.icon8
    }
  }
}
