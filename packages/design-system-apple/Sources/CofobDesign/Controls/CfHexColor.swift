import SwiftUI

/// A color as text, such as `#0ea5e9`.
struct CfHexColor: Equatable {
  let text: String

  /// Reads three or six digits with or without `#`.
  init?(_ text: String) {
    var digits = text.trimmingCharacters(in: .whitespaces).lowercased()
    if digits.hasPrefix("#") { digits.removeFirst() }
    if digits.count == 3 { digits = digits.map { "\($0)\($0)" }.joined() }
    guard digits.count == 6, digits.allSatisfy({ $0.isASCII && $0.isHexDigit }) else { return nil }
    self.text = "#" + digits
  }

  init(_ color: Color, in environment: EnvironmentValues) {
    let resolved = color.resolve(in: environment)
    let parts = [resolved.red, resolved.green, resolved.blue].map {
      Int((min(max($0, 0), 1) * 255).rounded())
    }
    text = "#" + parts.map { String(format: "%02x", $0) }.joined()
  }

  var color: Color {
    let value = Int(text.dropFirst(), radix: 16) ?? 0
    return Color(
      .sRGB, red: Double(value >> 16 & 255) / 255, green: Double(value >> 8 & 255) / 255,
      blue: Double(value & 255) / 255)
  }
}
