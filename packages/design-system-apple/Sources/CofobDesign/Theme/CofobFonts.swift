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
  #if os(macOS)
    @ScaledMetric(relativeTo: .body) private var textScale = 1.0
  #endif

  func body(content: Content) -> some View {
    let size = CfPlatform.size(environment.cfMetrics[keyPath: token], in: environment)
    #if os(iOS)
      // The audit of iOS finds only text styles that follow the text size.
      content.font(
        .system(.body, design: .monospaced, weight: weight)
          .scaled(by: size * scale / CfPlatform.pointSize(of: .body)))
    #else
      content.font(.system(size: size * scale * textScale, weight: weight, design: .monospaced))
    #endif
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
  static func cf(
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
