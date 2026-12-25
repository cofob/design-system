import CoreText
import SwiftUI

public enum CofobFonts {
  /// The files in `Resources/Fonts`, which are also PostScript names.
  static let names = ["Manrope-Regular", "Manrope-Medium", "Manrope-SemiBold", "Manrope-Bold"]

  private static let registration: Void = {
    let urls = names.compactMap {
      Bundle.module.url(forResource: $0, withExtension: "ttf", subdirectory: "Fonts")
    }
    CTFontManagerRegisterFontURLs(urls as CFArray, .process, true, nil)
  }()

  /// Makes Manrope available to the process. `cofobTheme` calls it.
  public static func register() { registration }
}

public enum CfFontWeight: Sendable, CaseIterable {
  case normal, medium, semibold, bold

  var fontName: String {
    switch self {
    case .normal: "Manrope-Regular"
    case .medium: "Manrope-Medium"
    case .semibold: "Manrope-SemiBold"
    case .bold: "Manrope-Bold"
    }
  }

  /// The OS does not make a custom font bolder for the Bold Text setting.
  func adjusted(for legibility: LegibilityWeight?) -> CfFontWeight {
    guard legibility == .bold else { return self }
    return self == .normal || self == .medium ? .semibold : .bold
  }
}

extension View {
  /// Manrope in the size of a token: `.cfFont(\.fontSm, weight: .semibold)`. It scales with Dynamic Type.
  public func cfFont(
    _ token: KeyPath<CfMetrics, CfFontSize> & Sendable, weight: CfFontWeight = .normal
  ) -> some View {
    modifier(CfFontModifier(token: token, weight: weight))
  }
}

extension View {
  /// The monospaced font of the OS in the size of a token.
  func cfMonoFont(
    _ token: KeyPath<CfMetrics, CfFontSize> & Sendable, weight: Font.Weight = .regular, scale: Double = 1
  ) -> some View {
    modifier(CfMonoFont(token: token, weight: weight, scale: scale))
  }
}

private struct CfMonoFont: ViewModifier {
  let token: KeyPath<CfMetrics, CfFontSize> & Sendable
  let weight: Font.Weight
  let scale: Double

  @Environment(\.self) private var environment

  func body(content: Content) -> some View {
    content.font(.cfMono(token, weight: weight, scale: scale, in: environment))
  }
}

private struct CfFontModifier: ViewModifier {
  let token: KeyPath<CfMetrics, CfFontSize> & Sendable
  let weight: CfFontWeight

  @Environment(\.self) private var environment

  func body(content: Content) -> some View {
    content.font(.cf(token, weight: weight, in: environment))
  }
}

extension Font {
  /// The only place that makes a font. In the `system` style the size is the one of the OS text style.
  package static func cf(
    _ token: KeyPath<CfMetrics, CfFontSize> & Sendable, weight: CfFontWeight,
    in environment: EnvironmentValues
  ) -> Font {
    let textStyle = textStyle(for: token)
    let size =
      switch environment.cofobTheme.style {
      case .cofob: CfPlatform.size(environment.cfMetrics[keyPath: token], in: environment)
      case .system: CfPlatform.pointSize(of: textStyle)
      }
    return .custom(
      weight.adjusted(for: environment.legibilityWeight).fontName, size: size, relativeTo: textStyle)
  }

  /// Manrope has no italic letters, so this font slants them, like a browser. It has the size of the Dynamic Type
  /// setting of the environment.
  @MainActor
  package static func cfItalic(
    _ token: KeyPath<CfMetrics, CfFontSize> & Sendable, weight: CfFontWeight = .normal,
    in environment: EnvironmentValues
  ) -> Font {
    let textStyle = textStyle(for: token)
    let size =
      environment.cofobTheme.style == .cofob
      ? CfPlatform.size(environment.cfMetrics[keyPath: token], in: environment)
      : CfPlatform.pointSize(of: textStyle)
    var slant = CGAffineTransform(a: 1, b: 0, c: tan(.pi / 15), d: 1, tx: 0, ty: 0)
    let name = weight.adjusted(for: environment.legibilityWeight).fontName as CFString
    return Font(
      CTFontCreateWithName(name, CfPlatform.scaled(size, relativeTo: textStyle, in: environment), &slant))
  }

  static func cfMono(
    _ token: KeyPath<CfMetrics, CfFontSize> & Sendable, weight: Font.Weight, scale: Double,
    in environment: EnvironmentValues
  ) -> Font {
    let size = CfPlatform.size(environment.cfMetrics[keyPath: token], in: environment)
    return .system(.body, design: .monospaced, weight: weight)
      .scaled(by: size * scale / CfPlatform.pointSize(of: .body))
  }

  /// The text style that has the role of a token.
  static func textStyle(for token: KeyPath<CfMetrics, CfFontSize>) -> TextStyle {
    switch token {
    case \.fontXs: .caption
    case \.fontSm: .subheadline
    case \.fontXl: .title3
    case \.font2xl: .title2
    case \.font3xl: .title
    case \.font4xl, \.font5xl: .largeTitle
    default: .body
    }
  }
}
