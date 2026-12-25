import SwiftUI

public enum CfProseSize: String, Sendable, CaseIterable {
  case narrow, `default`, full
}

/// The text of an article, with the correct space between its parts. A plain `Text` is a paragraph:
///
/// ```swift
/// CfProse {
///   CfProseHeading("Install")
///   Text("Run \(Text("npm ci").cfCode()) first.")
///   CfProseList {
///     Text("Check the version.")
///     Text("Restart the server.")
///   }
/// }
/// ```
///
/// Other components can be between the parts. Give them `cfProseBlock()`.
public struct CfProse<Content: View>: View {
  let size: CfProseSize
  let readableText: Bool
  let content: Content

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - size: The limit of the width.
  ///   - readableText: Limits the length of the lines of text, but not the width of code, tables, and blocks.
  public init(
    size: CfProseSize = .narrow, readableText: Bool = false, @ViewBuilder content: () -> Content
  ) {
    self.size = size
    self.readableText = readableText
    self.content = content()
  }

  public var body: some View {
    CfProseStack { content }
      .modifier(CfProseText())
      .modifier(CfTextMarks())
      .modifier(CfProseRoot(isReadable: readableText))
      .frame(maxWidth: maxWidth, alignment: .leading)
  }

  private var maxWidth: Double {
    switch size {
    case .narrow: CfConstants.contentNarrow
    case .default: CfConstants.contentDefault
    case .full: .infinity
    }
  }
}

extension View {
  /// More space around a component in a `CfProse`. `readableText` does not limit its width.
  public func cfProseBlock() -> some View { modifier(CfProseSpace(top: 1.5, isWide: true)) }
}

/// A heading in a `CfProse`: `CfProseHeading("Install", level: .h3)`.
public struct CfProseHeading: View {
  let title: Text
  let level: AccessibilityHeadingLevel

  @Environment(\.self) private var environment

  public init(_ title: LocalizedStringResource, level: AccessibilityHeadingLevel = .h2) {
    self.init(Text(title), level: level)
  }

  public init(_ title: Text, level: AccessibilityHeadingLevel = .h2) {
    self.title = title
    self.level = level
  }

  public var body: some View {
    let font = Self.font(level)
    let size = CfPlatform.size(environment.cfMetrics[keyPath: font], in: environment)
    let em = CfPlatform.size(environment.cfMetrics.fontMd, in: environment)
    title
      .cfFont(font, weight: .semibold)
      .foregroundStyle(.cf(level == .h6 ? \.textMuted : \.textStrong))
      .lineHeight(.multiple(factor: environment.cfMetrics.lineHeightSnug))
      .accessibilityAddTraits(.isHeader)
      .accessibilityHeading(level)
      .modifier(CfProseSpace(top: 1.5 * size / em, bottom: 0.5 * size / em, isWide: true))
  }

  package static func font(_ level: AccessibilityHeadingLevel) -> KeyPath<CfMetrics, CfFontSize> & Sendable {
    switch level {
    case .h1: \.font3xl
    case .h3: \.fontXl
    case .h4: \.fontLg
    case .h5: \.fontMd
    case .h6: \.fontSm
    default: \.font2xl
    }
  }
}

/// A quotation in a `CfProse`.
public struct CfProseQuote<Content: View>: View {
  let content: Content

  @Environment(\.cfMetrics) private var metrics

  public init(@ViewBuilder content: () -> Content) { self.content = content() }

  public var body: some View {
    CfProseStack { content }
      .foregroundStyle(.cf(\.textMuted))
      .padding(.leading, metrics.space1 + metrics.space4)
      .overlay(alignment: .leading) { Rectangle().fill(.cf(\.marker)).frame(width: metrics.space1) }
      .modifier(CfProseSpace(top: 1))
  }
}

/// Lines of code in a `CfProse`. For a title and a copy button use `CfCodeBlock`.
public struct CfProseCode: View {
  let code: String

  @Environment(\.cfMetrics) private var metrics

  public init(_ code: String) { self.code = code }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusLg)
    CfSideScroll {
      Text(verbatim: code).textSelection(.enabled).fixedSize().padding(metrics.space4)
    }
    .modifier(CfCodeFont())
    .background(.cf(\.surface), in: shape)
    .overlay { shape.strokeBorder(.cf(\.border)) }
    .environment(\.layoutDirection, .leftToRight)
    .modifier(CfProseSpace(top: 1, isWide: true))
  }
}

/// The line between two parts of a `CfProse`.
public struct CfProseDivider: View {
  public init() {}

  public var body: some View { CfHairline().modifier(CfProseSpace(top: 2, isWide: true)) }
}

/// A term and its meaning in a `CfProse`.
public struct CfProseDefinition: View {
  let term: Text
  let meaning: Text

  @Environment(\.cfProseEm) private var em

  public init(_ term: LocalizedStringResource, _ meaning: LocalizedStringResource) {
    self.init(Text(term), Text(meaning))
  }

  public init(_ term: Text, _ meaning: Text) {
    self.term = term
    self.meaning = meaning
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      term.cfFont(\.fontMd, weight: .semibold).foregroundStyle(.cf(\.textStrong))
      meaning.padding(.leading, em * CfProseItemMarker.width)
    }
    .modifier(CfProseSpace(top: 0.75))
  }
}

// MARK: Layout

/// The space above and below a part. Between two parts only the larger one counts.
struct CfProseMargin: LayoutValueKey {
  struct Space: Equatable {
    var top: Double
    var bottom: Double
    var isWide: Bool
  }

  static let defaultValue: Space? = nil
}

/// Sets the space around a part, in sizes of the font.
struct CfProseSpace: ViewModifier {
  let top: Double
  var bottom: Double?
  var isWide = false

  @Environment(\.cfProseEm) private var em

  func body(content: Content) -> some View {
    content.layoutValue(
      key: CfProseMargin.self,
      value: CfProseMargin.Space(top: top * em, bottom: (bottom ?? top) * em, isWide: isWide))
  }
}

extension EnvironmentValues {
  /// The size of the font of the text.
  @Entry var cfProseEm = 16.0
  @Entry var cfProseTextWidth: Double?
}

/// The parts one below the other.
package struct CfProseStack<Content: View>: View {
  let space: Double
  let content: Content

  @Environment(\.cfProseEm) private var em
  @Environment(\.cfProseTextWidth) private var textWidth

  /// - Parameter space: The space around a part without its own, in sizes of the font.
  package init(space: Double = 1, @ViewBuilder content: () -> Content) {
    self.space = space
    self.content = content()
  }

  package var body: some View {
    CfProseLayout(space: space * em, textWidth: textWidth.map { CGFloat($0) }) { content }
      .frame(maxWidth: .infinity, alignment: .leading)
  }
}

private struct CfProseLayout: Layout {
  let space: Double
  let textWidth: CGFloat?

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let sizes = subviews.map { $0.sizeThatFits(self.proposal(for: $0, width: proposal.width)) }
    return CGSize(
      width: sizes.map(\.width).max() ?? 0,
      height: sizes.map(\.height).reduce(0, +) + gaps(subviews).reduce(0, +))
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    let gaps = gaps(subviews)
    var y = bounds.minY
    for (index, subview) in subviews.enumerated() {
      let proposal = self.proposal(for: subview, width: bounds.width)
      y += gaps[index]
      subview.place(at: CGPoint(x: bounds.minX, y: y), proposal: proposal)
      y += subview.sizeThatFits(proposal).height
    }
  }

  /// The first line of a list item is at the line of its marker.
  func explicitAlignment(
    of guide: VerticalAlignment, in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews,
    cache: inout ()
  ) -> CGFloat? {
    guard guide == .firstTextBaseline, let first = subviews.first else { return nil }
    return bounds.minY + first.dimensions(in: self.proposal(for: first, width: bounds.width))[guide]
  }

  private func proposal(for subview: LayoutSubview, width: CGFloat?) -> ProposedViewSize {
    guard let textWidth, subview[CfProseMargin.self]?.isWide != true else {
      return ProposedViewSize(width: width, height: nil)
    }
    return ProposedViewSize(width: min(width ?? textWidth, textWidth), height: nil)
  }

  private func gaps(_ subviews: Subviews) -> [Double] {
    let margins = subviews.map {
      $0[CfProseMargin.self] ?? CfProseMargin.Space(top: space, bottom: space, isWide: false)
    }
    return margins.indices.map { $0 == 0 ? 0 : max(margins[$0 - 1].bottom, margins[$0].top) }
  }
}

/// The style of the text of an article.
struct CfProseText: ViewModifier {
  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    content
      .cfFont(\.fontMd)
      .foregroundStyle(.cf(\.text))
      .lineHeight(.multiple(factor: metrics.lineHeightNormal + 0.15))
      .tint(CfColor(token: \.accent))
  }
}

/// Gives the size of the font to all parts.
private struct CfProseRoot: ViewModifier {
  let isReadable: Bool

  @Environment(\.self) private var environment
  @ScaledMetric(relativeTo: .body) private var scale = 1.0

  func body(content: Content) -> some View {
    let isCofob = environment.cofobTheme.style == .cofob
    let size =
      isCofob
      ? CfPlatform.size(environment.cfMetrics.fontMd, in: environment) : CfPlatform.pointSize(of: .body)
    content
      .environment(\.cfProseEm, size * scale)
      .environment(\.cfProseTextWidth, isReadable ? size * scale * 38 : nil)
  }
}
