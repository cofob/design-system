import SwiftUI

/// The meaning of a color.
public enum CfTone: String, Sendable, CaseIterable {
  case neutral, accent, info, success, warning, danger

  var text: CfColor.Token {
    switch self {
    case .neutral: \.textStrong
    case .accent: \.accent
    case .info: \.info
    case .success: \.success
    case .warning: \.warning
    case .danger: \.danger
    }
  }

  var border: CfColor.Token {
    switch self {
    case .neutral, .accent: \.border
    case .info: \.infoBorder
    case .success: \.successBorder
    case .warning: \.warningBorder
    case .danger: \.dangerBorder
    }
  }

  /// The background behind the color of the tone.
  var surface: CfColor.Token {
    switch self {
    case .neutral: \.surfaceMuted
    case .accent: \.accentSoft
    case .info: \.infoSurface
    case .success: \.successSurface
    case .warning: \.warningSurface
    case .danger: \.dangerSurface
    }
  }

  /// The color of a small text on `surface`.
  var softText: CfColor.Token { self == .neutral ? \.textMuted : text }
}
