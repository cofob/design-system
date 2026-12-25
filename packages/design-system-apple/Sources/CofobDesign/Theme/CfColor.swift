import SwiftUI

/// A color token that follows the color scheme and the contrast: `.foregroundStyle(.cf(\.textMuted))`.
public struct CfColor: ShapeStyle {
  public typealias Token = KeyPath<CfPalette, CfRGBA> & Sendable

  let token: Token

  public func resolve(in environment: EnvironmentValues) -> Color {
    Color(environment.cfPalette[keyPath: token])
  }
}

extension ShapeStyle where Self == CfColor {
  public static func cf(_ token: CfColor.Token) -> CfColor { CfColor(token: token) }
}

extension Color {
  public init(_ value: CfRGBA) {
    self.init(.sRGB, red: value.red, green: value.green, blue: value.blue, opacity: value.opacity)
  }
}
