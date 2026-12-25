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
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfButtonTone) private var tone

  var body: some View {
    Group {
      switch theme.style {
      case .cofob:
        button.buttonStyle(CofobButtonStyle(style: style)).focusEffectDisabled()
      case .system:
        button
          .modifier(CfSystemButtonStyle(variant: style.variant))
          .controlSize(CfPlatform.controlSize(style.size, density: theme.density))
          .cfTarget()
      }
    }
    .environment(\.cfLoading, style.loading)
    .compositingGroup()
    .opacity(style.loading ? 0.55 : 1)
    .modifier(CfLoadingAccessibility(isActive: style.loading, configuration: configuration))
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
      .modifier(CfSystemTone(tone: theme.style == .system && style.variant.hasTone ? tone : nil))
      .cfProminentText(theme.style == .system && [.primary, .danger].contains(style.variant))
      .frame(maxWidth: style.fullWidth ? .infinity : nil)
    }
  }
}

/// The button of the app keeps its action, so a loading button needs a disabled element for assistive apps.
struct CfLoadingAccessibility: ViewModifier {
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
struct CofobButtonStyle: ButtonStyle {
  let style: CfButtonStyle

  func makeBody(configuration: Configuration) -> some View {
    CofobButtonBody(variant: style.variant, size: style.size, configuration: configuration)
  }
}

private struct CofobButtonBody: View {
  let variant: CfButtonVariant
  let size: CfControlSize
  let configuration: ButtonStyleConfiguration

  @Environment(\.cfButtonTone) private var tone
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    CfButtonFace(
      colors: variant.colors(tone: tone), height: size.height(metrics), padding: padding,
      isPressed: configuration.isPressed, label: configuration.label)
  }

  private var padding: Double {
    switch size {
    case .sm: metrics.space3
    case .md: metrics.space4
    case .lg: metrics.space5
    }
  }
}

extension CfButtonVariant {
  func colors(tone: CfTone?) -> CfButtonColors {
    switch self {
    case .primary: CfButtonColors(text: \.accentContrast, background: \.accent, hover: \.accentHover)
    case .secondary:
      CfButtonColors(
        text: tone?.text ?? \.textStrong, background: \.surfaceRaised, hover: \.surfaceMuted,
        border: tone?.border ?? \.border)
    case .ghost:
      CfButtonColors(
        text: tone?.text ?? \.accent, background: \.transparent, hover: \.accentSoft, border: tone?.border)
    case .danger:
      CfButtonColors(text: \.dangerContrast, background: \.dangerSolid, hover: \.dangerSolidHover)
    }
  }
}

/// The stock look of a button in the colors of the design system.
struct CfSystemButtonStyle: ViewModifier {
  let variant: CfButtonVariant

  @Environment(\.cfPalette) private var palette
  @Environment(\.cfInControlGroup) private var inControlGroup

  func body(content: Content) -> some View {
    if inControlGroup {
      content
    } else {
      switch variant {
      case .primary: content.buttonStyle(.borderedProminent).tint(Color(palette.accentSolid))
      case .secondary: content.buttonStyle(.bordered).tint(secondaryTint)
      case .ghost: content.buttonStyle(.borderless).tint(Color(palette.accent))
      case .danger: content.buttonStyle(.borderedProminent).tint(Color(palette.dangerSolid))
      }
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

/// Colors the label of a stock button.
struct CfSystemTone: ViewModifier {
  let tone: CfTone?

  func body(content: Content) -> some View {
    if let tone { content.foregroundStyle(.cf(tone.text)) } else { content }
  }
}

extension CfButtonVariant {
  var hasTone: Bool { self == .secondary || self == .ghost }
}
