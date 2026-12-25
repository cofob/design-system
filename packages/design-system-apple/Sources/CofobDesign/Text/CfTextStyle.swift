import SwiftUI

public enum CfTextTone: String, Sendable, CaseIterable {
  case `default`, muted, subtle
}

public enum CfHeadingSize: String, Sendable, CaseIterable {
  case sm, md, lg, xl
  case xxl = "2xl"

  var font: KeyPath<CfMetrics, CfFontSize> & Sendable {
    switch self {
    case .sm: \.fontLg
    case .md: \.fontXl
    case .lg: \.font2xl
    case .xl: \.font3xl
    case .xxl: \.font4xl
    }
  }
}

extension View {
  /// The size, the color, and the line height of text: `Text("Updated today").cfText(.sm, tone: .muted)`.
  ///
  /// Links in the text have the accent color. For fewer lines use `lineLimit(_:)`.
  public func cfText(_ size: CfControlSize = .md, tone: CfTextTone = .default) -> some View {
    modifier(CfTextStyle(size: size, tone: tone))
  }

  /// A heading: `Text("Releases").cfHeading(.h2)`.
  ///
  /// - Parameter size: Another size than the one of the level.
  public func cfHeading(_ level: AccessibilityHeadingLevel = .h2, size: CfHeadingSize? = nil) -> some View {
    modifier(CfHeading(level: level, size: size))
  }
}

private struct CfTextStyle: ViewModifier {
  let size: CfControlSize
  let tone: CfTextTone

  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    content
      .cfFont(size.font)
      .foregroundStyle(.cf(color))
      .lineHeight(.multiple(factor: metrics.lineHeightNormal))
      .tint(CfColor(token: \.accent))
      .modifier(CfTextMarks())
  }

  private var color: CfColor.Token {
    switch tone {
    case .default: \.text
    case .muted: \.textMuted
    case .subtle: \.textSubtle
    }
  }
}

private struct CfHeading: ViewModifier {
  let level: AccessibilityHeadingLevel
  let size: CfHeadingSize?

  @Environment(\.self) private var environment

  func body(content: Content) -> some View {
    let size = CfPlatform.size(environment.cfMetrics[keyPath: font], in: environment)
    let isCofob = environment.cofobTheme.style == .cofob
    content
      .cfFont(font, weight: level == .h1 ? .semibold : .medium)
      .foregroundStyle(.cf(\.textStrong))
      .lineHeight(.multiple(factor: environment.cfMetrics.lineHeightTight))
      .tracking(isCofob ? size * CfConstants.letterSpacingTight : 0)
      .tint(CfColor(token: \.accent))
      .modifier(CfTextMarks())
      .accessibilityAddTraits(.isHeader)
      .accessibilityHeading(level)
  }

  private var font: KeyPath<CfMetrics, CfFontSize> & Sendable {
    if let size { return size.font }
    return switch level {
    case .h1: \.font5xl
    case .h3: \.font3xl
    case .h4: \.font2xl
    case .h5: \.fontXl
    case .h6: \.fontLg
    default: \.font4xl
    }
  }
}
