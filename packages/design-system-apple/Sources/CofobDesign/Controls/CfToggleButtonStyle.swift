import SwiftUI

/// A button that stays on: `Toggle("Pin note", systemImage: "pin", isOn: $on).toggleStyle(.cfButton())`.
public struct CfToggleButtonStyle: ToggleStyle {
  let size: CfIconSize
  let iconOnly: Bool
  /// The lighter colors of a toggle group.
  var isSoft = false

  public func makeBody(configuration: Configuration) -> some View {
    CfToggleButton(style: self, configuration: configuration)
  }
}

extension ToggleStyle where Self == CfToggleButtonStyle {
  public static func cfButton(size: CfIconSize = .md, iconOnly: Bool = false) -> CfToggleButtonStyle {
    CfToggleButtonStyle(size: size, iconOnly: iconOnly)
  }
}

private struct CfToggleButton: View {
  let style: CfToggleButtonStyle
  let configuration: ToggleStyleConfiguration

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfPalette) private var palette

  var body: some View {
    switch theme.style {
    case .cofob:
      Button {
        configuration.isOn.toggle()
      } label: {
        label
      }
      .buttonStyle(CofobToggleButtonStyle(style: style, isOn: configuration.isOn))
      .focusEffectDisabled()
      .accessibilityRemoveTraits(.isButton)
      .accessibilityAddTraits(.isToggle)
      .accessibilityValue(Text(verbatim: configuration.isOn ? "1" : "0"))
    case .system:
      Toggle(isOn: configuration.$isOn) { label }
        .toggleStyle(.button)
        .tint(Color(palette.accentSolid))
        .controlSize(style.size.controlSize(density: theme.density))
        .cfTarget()
    }
  }

  private var label: some View {
    configuration.label
      .labelStyle(CfToggleLabelStyle(iconOnly: style.iconOnly))
      .cfFont(style.size.font, weight: theme.style == .cofob ? .semibold : .medium)
  }
}

private struct CfToggleLabelStyle: LabelStyle {
  let iconOnly: Bool

  @ViewBuilder func makeBody(configuration: Configuration) -> some View {
    if iconOnly {
      Label(configuration).labelStyle(.iconOnly)
    } else {
      Label(configuration).labelStyle(CfButtonLabelStyle(iconPlacement: .leading))
    }
  }
}

private struct CofobToggleButtonStyle: ButtonStyle {
  let style: CfToggleButtonStyle
  let isOn: Bool

  func makeBody(configuration: Configuration) -> some View {
    CofobToggleButtonBody(style: style, isOn: isOn, configuration: configuration)
  }
}

private struct CofobToggleButtonBody: View {
  let style: CfToggleButtonStyle
  let isOn: Bool
  let configuration: ButtonStyleConfiguration

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    let height = style.size.height(metrics)
    CfButtonFace(
      colors: colors, height: height, width: style.iconOnly ? height : nil,
      padding: style.iconOnly ? 0 : padding, radius: style.size.radius(metrics),
      isPressed: configuration.isPressed, label: configuration.label)
  }

  private var colors: CfButtonColors {
    if !style.isSoft { return (isOn ? CfButtonVariant.primary : .secondary).colors(tone: nil) }
    if isOn {
      return CfButtonColors(
        text: \.accent, background: \.accentSoft, hover: \.accentSoft, border: \CfPalette.accent)
    }
    return CfButtonColors(
      text: \.text, background: \.surfaceRaised, hover: \.surfaceMuted, border: \CfPalette.border)
  }

  private var padding: Double {
    switch style.size {
    case .xs: metrics.space2
    case .sm: metrics.space3
    case .md, .lg: style.isSoft ? metrics.space3 : style.size == .md ? metrics.space4 : metrics.space5
    }
  }
}
