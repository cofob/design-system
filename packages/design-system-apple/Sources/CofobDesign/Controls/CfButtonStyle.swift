import SwiftUI

public enum CfButtonVariant: String, Sendable, CaseIterable {
  case primary, secondary, ghost, danger
}

/// The look of a button: `Button("Save") {}.buttonStyle(.cf(.primary))`.
///
/// Use `Label` for an icon before the text. Add `.labelStyle(.cfEndIcon)` to the label for an icon after it.
public struct CfButtonStyle: PrimitiveButtonStyle {
  let variant: CfButtonVariant
  let size: CfControlSize
  let loading: Bool
  let fullWidth: Bool

  public func makeBody(configuration: Configuration) -> some View {
    CfButton(style: self, configuration: configuration)
  }
}

extension PrimitiveButtonStyle where Self == CfButtonStyle {
  /// - Parameters:
  ///   - loading: Shows a spinner in place of the icon and ignores presses. The button keeps the focus.
  ///   - fullWidth: Fills the width of the parent.
  public static func cf(
    _ variant: CfButtonVariant = .primary, size: CfControlSize = .md, loading: Bool = false,
    fullWidth: Bool = false
  ) -> CfButtonStyle {
    CfButtonStyle(variant: variant, size: size, loading: loading, fullWidth: fullWidth)
  }
}

private struct CfButton: View {
  let style: CfButtonStyle
  let configuration: PrimitiveButtonStyleConfiguration

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfPalette) private var palette
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    Group {
      switch theme.style {
      case .cofob:
        button.buttonStyle(CofobButtonStyle(style: style)).focusEffectDisabled()
      case .system:
        systemButton
          .controlSize(CfPlatform.controlSize(style.size, density: theme.density))
          .cfTarget()
      }
    }
    .environment(\.cfLoading, style.loading)
    .compositingGroup()
    .opacity(style.loading ? 0.55 : 1)
    .modifier(LoadingAccessibility(isActive: style.loading, configuration: configuration))
  }

  private var button: some View {
    Button(role: configuration.role) {
      if !style.loading { configuration.trigger() }
    } label: {
      HStack(spacing: metrics.space2) {
        if style.loading { CfSpinner() }
        configuration.label.labelStyle(CfButtonLabelStyle(iconPlacement: .leading))
      }
      // On the label, because a stock button of the Mac ignores the font around it.
      .cfFont(style.size.font, weight: theme.style == .cofob ? .semibold : .medium)
      .frame(maxWidth: style.fullWidth ? .infinity : nil)
    }
  }

  @ViewBuilder private var systemButton: some View {
    switch style.variant {
    case .primary: button.buttonStyle(.borderedProminent).tint(Color(palette.accentSolid))
    case .secondary: button.buttonStyle(.bordered).tint(secondaryTint)
    case .ghost: button.buttonStyle(.borderless).tint(Color(palette.accent))
    case .danger: button.buttonStyle(.borderedProminent).tint(Color(palette.dangerSolid))
    }
  }

  /// The Mac draws a neutral button without a tint. iOS colors the text with the tint around the button.
  private var secondaryTint: Color? {
    #if os(macOS)
      nil
    #else
      Color(palette.accent)
    #endif
  }
}

/// The button of the app keeps its action, so a loading button needs a disabled element for assistive apps.
private struct LoadingAccessibility: ViewModifier {
  let isActive: Bool
  let configuration: PrimitiveButtonStyleConfiguration

  func body(content: Content) -> some View {
    content.accessibilityRepresentation {
      if isActive {
        Button(role: configuration.role) {
        } label: {
          configuration.label
        }
        .disabled(true)
        .accessibilityValue(Text("Loading", bundle: .module))
      } else {
        content
      }
    }
  }
}

/// The drawing of the `cofob` style. The stock button keeps the role, the actions, and the keys.
private struct CofobButtonStyle: ButtonStyle {
  let style: CfButtonStyle

  func makeBody(configuration: Configuration) -> some View {
    CofobButtonBody(variant: style.variant, size: style.size, configuration: configuration)
  }
}

private struct CofobButtonBody: View {
  let variant: CfButtonVariant
  let size: CfControlSize
  let configuration: ButtonStyleConfiguration

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.isFocused) private var isFocused
  @Environment(\.cfLoading) private var loading
  @State private var isHovered = false

  var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusMd)
    let isHighlighted = isHovered && isEnabled && !loading
    configuration.label
      .foregroundStyle(.cf(colors.text))
      .padding(.horizontal, inlinePadding)
      .frame(minHeight: size.height(metrics))
      .background(.cf(isHighlighted ? colors.hover : colors.background), in: shape)
      .overlay { if variant == .secondary { shape.strokeBorder(.cf(\.border)) } }
      .overlay {
        if configuration.isPressed && !loading { shape.strokeBorder(.cf(colors.text)).opacity(0.28) }
      }
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusMd)
      .cfAnimation(.cfFast, value: isHighlighted)
      .compositingGroup()
      .opacity(isEnabled ? 1 : 0.55)
      .cfTarget()
      .contentShape(.rect)
      .onHover { isHovered = $0 }
  }

  private var inlinePadding: Double {
    switch size {
    case .sm: metrics.space3
    case .md: metrics.space4
    case .lg: metrics.space5
    }
  }

  private var colors: (text: CfColor.Token, background: CfColor.Token, hover: CfColor.Token) {
    switch variant {
    case .primary: (\.accentContrast, \.accent, \.accentHover)
    case .secondary: (\.textStrong, \.surfaceRaised, \.surfaceMuted)
    case .ghost: (\.accent, \.transparent, \.accentSoft)
    case .danger: (\.dangerContrast, \.dangerSolid, \.dangerSolidHover)
    }
  }
}

extension CfPalette {
  var transparent: CfRGBA { 0x0000_0000 }
}

extension EnvironmentValues {
  @Entry var cfLoading = false
}
