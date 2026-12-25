import SwiftUI

/// A color token that follows the color scheme and the contrast: `.foregroundStyle(.cf(\.textMuted))`.
public struct CfColor: ShapeStyle, Hashable {
  public typealias Token = KeyPath<CfPalette, CfRGBA> & Sendable

  let token: Token

  public func resolve(in environment: EnvironmentValues) -> Color {
    Color(environment.cfPalette[keyPath: token])
  }
}

extension ShapeStyle where Self == CfColor {
  public static func cf(_ token: CfColor.Token) -> CfColor { CfColor(token: token) }
}

/// The color of a text in a row. It is white on the accent color of a selected row in the active window.
struct CfRowColor: ShapeStyle {
  let token: CfColor.Token

  func resolve(in environment: EnvironmentValues) -> Color {
    environment.backgroundProminence == .increased
      ? .white : CfColor(token: token).resolve(in: environment)
  }
}

extension ShapeStyle where Self == CfRowColor {
  static func cfRow(_ token: CfColor.Token) -> CfRowColor { CfRowColor(token: token) }
}

extension Color {
  public init(_ value: CfRGBA) {
    self.init(.sRGB, red: value.red, green: value.green, blue: value.blue, opacity: value.opacity)
  }
}
