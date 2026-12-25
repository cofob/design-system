import SwiftUI

/// The look of the controls.
public enum CfStyle: String, Sendable, CaseIterable {
  /// The look of the web design system.
  case cofob
  /// The stock controls of the OS with the colors and the font of the design system.
  case system
}

public enum CfColorMode: String, Sendable, CaseIterable {
  case light, dark, system

  /// `nil` follows the OS.
  public var colorScheme: ColorScheme? {
    switch self {
    case .light: .light
    case .dark: .dark
    case .system: nil
    }
  }
}

public enum CfDensity: String, Sendable, CaseIterable {
  case comfortable, compact, dense

  /// `compact` on the Mac, `comfortable` on touch devices.
  public static var platformDefault: CfDensity { CfPlatform.defaultDensity }
}

/// The size of a control.
public enum CfControlSize: String, Sendable, CaseIterable {
  case sm, md, lg
}

public struct CofobTheme: Sendable, Hashable {
  public var style: CfStyle
  public var colorMode: CfColorMode
  public var density: CfDensity

  public init(
    style: CfStyle = .cofob, colorMode: CfColorMode = .system, density: CfDensity = .platformDefault
  ) {
    self.style = style
    self.colorMode = colorMode
    self.density = density
  }
}

extension EnvironmentValues {
  /// To change the density of one part: `.environment(\.cofobTheme.density, .dense)`.
  @Entry public var cofobTheme = CofobTheme()

  /// The colors for the current color scheme and contrast.
  public var cfPalette: CfPalette {
    switch (colorScheme, colorSchemeContrast) {
    case (.dark, .increased): .highContrastDark
    case (.dark, _): .dark
    case (_, .increased): .highContrastLight
    default: .light
    }
  }

  /// The sizes for the current density.
  public var cfMetrics: CfMetrics { CfPlatform.metrics(in: self) }
}

extension View {
  /// Sets the theme. Use it at the root of each scene. A change of `style` resets focus and state.
  public func cofobTheme(_ theme: CofobTheme = CofobTheme()) -> some View {
    modifier(CofobThemeModifier(theme: theme))
  }
}

private struct CofobThemeModifier: ViewModifier {
  let theme: CofobTheme

  init(theme: CofobTheme) {
    self.theme = theme
    CofobFonts.register()
  }

  func body(content: Content) -> some View {
    content
      .modifier(CofobTint())
      .cfFont(\.fontMd)
      .environment(\.cofobTheme, theme)
      .preferredColorScheme(theme.colorMode.colorScheme)
  }
}

/// White text on the tint has enough contrast only with the solid accent.
private struct CofobTint: ViewModifier {
  @Environment(\.cfPalette) private var palette

  func body(content: Content) -> some View {
    content.tint(Color(palette.accentSolid))
  }
}
