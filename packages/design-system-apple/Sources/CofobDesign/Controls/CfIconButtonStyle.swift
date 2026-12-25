import SwiftUI

/// The size of a control that shows an icon.
public enum CfIconSize: String, Sendable, CaseIterable {
  case xs, sm, md, lg

  func height(_ metrics: CfMetrics) -> Double {
    switch self {
    case .xs: metrics.controlHeightXs
    case .sm: metrics.controlHeightSm
    case .md: metrics.controlHeightMd
    case .lg: metrics.controlHeightLg
    }
  }

  func icon(_ metrics: CfMetrics) -> Double {
    switch self {
    case .xs: metrics.icon3_5
    case .sm: metrics.icon4
    case .md: metrics.icon5
    case .lg: metrics.icon6
    }
  }

  var font: KeyPath<CfMetrics, CfFontSize> & Sendable {
    switch self {
    case .xs: \.fontXs
    case .sm: \.fontSm
    case .md: \.fontMd
    case .lg: \.fontLg
    }
  }

  func radius(_ metrics: CfMetrics) -> Double { self == .xs ? metrics.radiusSm : metrics.radiusMd }

  func controlSize(density: CfDensity) -> ControlSize {
    switch self {
    case .xs: .mini
    case .sm: CfPlatform.controlSize(.sm, density: density)
    case .md: CfPlatform.controlSize(.md, density: density)
    case .lg: CfPlatform.controlSize(.lg, density: density)
    }
  }
}

/// A square button with an icon: `Button("Add item", systemImage: "plus") { add() }.buttonStyle(.cfIcon())`.
///
/// The title is the name for assistive apps. Show it with `.help("Add item")`.
public struct CfIconButtonStyle: PrimitiveButtonStyle {
  let variant: CfButtonVariant
  let size: CfIconSize
  let tone: CfTone?
  let loading: Bool

  public func makeBody(configuration: Configuration) -> some View {
    CfIconButton(style: self, configuration: configuration)
  }
}

extension PrimitiveButtonStyle where Self == CfIconButtonStyle {
  /// - Parameters:
  ///   - tone: The color of the icon of a secondary or a ghost button.
  ///   - loading: Shows a spinner in place of the icon and ignores presses. The button keeps the focus.
  public static func cfIcon(
    _ variant: CfButtonVariant = .secondary, size: CfIconSize = .md, tone: CfTone? = nil,
    loading: Bool = false
  ) -> CfIconButtonStyle {
    CfIconButtonStyle(variant: variant, size: size, tone: tone, loading: loading)
  }
}

private struct CfIconButton: View {
  let style: CfIconButtonStyle
  let configuration: PrimitiveButtonStyleConfiguration

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    let button = Button(role: configuration.role) {
      if !style.loading { configuration.trigger() }
    } label: {
      icon
    }
    Group {
      switch theme.style {
      case .cofob:
        button.buttonStyle(CofobIconButtonStyle(style: style)).focusEffectDisabled()
      case .system:
        button
          .modifier(CfSystemButtonStyle(variant: style.variant))
          .controlSize(style.size.controlSize(density: theme.density))
          .cfTarget()
      }
    }
    .environment(\.cfLoading, style.loading)
    .compositingGroup()
    .opacity(style.loading ? 0.55 : 1)
    .modifier(CfLoadingAccessibility(isActive: style.loading, configuration: configuration))
  }

  @ViewBuilder private var icon: some View {
    ZStack {
      if style.loading { CfSpinner() }
      configuration.label
        .labelStyle(.iconOnly)
        .cfFont(style.size.font, weight: .semibold)
        .modifier(CfSystemTone(tone: theme.style == .system && style.variant.hasTone ? style.tone : nil))
        // The stock button takes its height from the symbol, and symbols have different heights.
        .frame(height: theme.style == .system ? style.size.icon(metrics) * 0.8 : nil)
        .opacity(style.loading ? 0 : 1)
    }
  }
}

private struct CofobIconButtonStyle: ButtonStyle {
  let style: CfIconButtonStyle

  func makeBody(configuration: Configuration) -> some View {
    CofobIconButtonBody(style: style, configuration: configuration)
  }
}

private struct CofobIconButtonBody: View {
  let style: CfIconButtonStyle
  let configuration: ButtonStyleConfiguration

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    let height = style.size.height(metrics)
    CfButtonFace(
      colors: colors, height: height, width: height, radius: style.size.radius(metrics),
      isPressed: configuration.isPressed,
      label: configuration.label.font(.system(size: style.size.icon(metrics) * 0.8, weight: .medium)))
  }

  private var colors: CfButtonColors {
    var colors = style.variant.colors(tone: nil)
    if style.variant.hasTone, let tone = style.tone { colors.text = tone.text }
    return colors
  }
}
