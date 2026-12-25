import SwiftUI

/// The drawing behind a part of a text. `cfText` and `cfHeading` draw it.
struct CfTextMark: TextAttribute, Equatable {
  enum Kind: Hashable {
    case code, highlight, blueLine, rainbow
    case terminal(CfTerminalColor)
  }

  let kind: Kind
}

extension Text {
  /// Code in a text: `Text("Run \(Text("npm ci").cfCode()) before the build.").cfText()`.
  public func cfCode() -> Text {
    // The box needs space in the line. The space does not allow a line break.
    let space = Text(verbatim: "\u{202F}")
    return Text("\(space)\(monospaced())\(space)").customAttribute(CfTextMark(kind: .code))
  }

  /// The blue line behind a part of a heading: `Text("Notes on \(Text("web design").cfBlueLine())").cfHeading()`.
  public func cfBlueLine(rainbow: Bool = false) -> Text {
    customAttribute(CfTextMark(kind: rainbow ? .rainbow : .blueLine))
  }

  /// A text with marks at each match of the query. Use it with `cfText()`.
  public init(_ text: String, highlighting query: String, caseSensitive: Bool = false) {
    self = Self.parts(of: text, matching: query, caseSensitive: caseSensitive)
      .reduce(Text(verbatim: "")) { result, part in
        let text = Text(verbatim: part.value)
        let match = text.foregroundStyle(.cf(\.markerContrast)).customAttribute(CfTextMark(kind: .highlight))
        return Text("\(result)\(part.isMatch ? match : text)")
      }
  }

  static func parts(
    of text: String, matching query: String, caseSensitive: Bool
  ) -> [(value: String, isMatch: Bool)] {
    let query = query.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !query.isEmpty else { return [(text, false)] }
    var parts: [(String, Bool)] = []
    var start = text.startIndex
    while let match = text.range(
      of: query, options: caseSensitive ? [] : .caseInsensitive, range: start..<text.endIndex)
    {
      parts.append((String(text[start..<match.lowerBound]), false))
      parts.append((String(text[match]), true))
      start = match.upperBound
    }
    parts.append((String(text[start...]), false))
    return parts.filter { !$0.0.isEmpty }
  }
}

extension EnvironmentValues {
  @Entry var cfAnimatesBlueLine = false
}

extension View {
  /// Draws the blue lines of the headings inside when they appear. Reduce Motion turns this off.
  public func cfAnimatesBlueLine(_ enabled: Bool = true) -> some View {
    environment(\.cfAnimatesBlueLine, enabled)
  }
}

/// Draws the marks behind the texts inside. A `TextRenderer` with display padding moves the text in right-to-left
/// layouts.
package struct CfTextMarks: ViewModifier {
  @Environment(\.self) private var environment
  @State private var progress: Double?

  package init() {}

  package func body(content: Content) -> some View {
    let animates = environment.cfAnimatesBlueLine && !environment.accessibilityReduceMotion
    content
      .backgroundPreferenceValue(Text.LayoutKey.self) { texts in
        GeometryReader { geometry in
          let texts = texts.filter { $0.layout.contains { $0.contains { $0[CfTextMark.self] != nil } } }
          if !texts.isEmpty {
            CfMarkDrawing(
              texts: texts.map { (geometry[$0.origin], $0.layout) },
              palette: environment.cfPalette, radius: environment.cfMetrics.radiusXs,
              isRightToLeft: environment.layoutDirection == .rightToLeft,
              progress: animates ? progress ?? 0 : 1)
          }
        }
        .environment(\.layoutDirection, .leftToRight)
      }
      // A container with the same modifier must not draw the marks again.
      .transformPreference(Text.LayoutKey.self) { $0 = [] }
      .onAppear {
        guard animates else { return }
        withAnimation(.timingCurve(0.25, 0.1, 0.25, 1, duration: 0.75)) { progress = 1 }
      }
  }
}

private struct CfMarkDrawing: View, Animatable {
  let texts: [(origin: CGPoint, layout: Text.Layout)]
  let palette: CfPalette
  let radius: Double
  let isRightToLeft: Bool
  var progress: Double

  /// The blue line is a little larger than its text.
  private static let overflow = 12.0

  nonisolated var animatableData: Double {
    get { progress }
    set { progress = newValue }
  }

  var body: some View {
    Canvas { context, _ in
      for text in texts {
        var context = context
        context.translateBy(x: text.origin.x + Self.overflow, y: text.origin.y + Self.overflow)
        for line in text.layout {
          for (mark, rect) in marks(in: line) { draw(mark, in: rect, context: context) }
        }
      }
    }
    .padding(-Self.overflow)
    .allowsHitTesting(false)
    .accessibilityHidden(true)
  }

  /// The marks of a line. Runs next to each other with the same mark are one.
  private func marks(in line: Text.Layout.Line) -> [(CfTextMark, CGRect)] {
    var marks: [(mark: CfTextMark, rect: CGRect)] = []
    var isOpen = false
    for run in line {
      let rect = run.typographicBounds.rect
      if let mark = run[CfTextMark.self] {
        if isOpen, let last = marks.last, last.mark == mark {
          marks[marks.count - 1].rect = last.rect.union(rect)
        } else {
          marks.append((mark, rect))
        }
        isOpen = true
      } else {
        isOpen = false
      }
    }
    return marks
  }

  private func draw(_ mark: CfTextMark, in rect: CGRect, context: GraphicsContext) {
    switch mark.kind {
    case .code:
      let shape = Path(roundedRect: rect.insetBy(dx: 0, dy: -1), cornerRadius: radius)
      context.fill(shape, with: .color(Color(palette.surfaceMuted)))
    case .highlight:
      context.fill(Path(roundedRect: rect, cornerRadius: radius), with: .color(Color(palette.marker)))
    case .terminal(let color):
      context.fill(Path(rect), with: .style(color.style(CfTerminalColor.backgrounds)))
    case .blueLine, .rainbow:
      guard progress > 0 else { return }
      let width = min(rect.width * 0.75, 288) * progress
      let height = rect.height * 0.5
      let x = isRightToLeft ? rect.minX - 4 : rect.maxX + 4 - width
      let bar = CGRect(x: x, y: rect.maxY - max(2, rect.height * 0.07) - height, width: width, height: height)
      // A skew of 6 degrees around the middle.
      let transform = CGAffineTransform(translationX: bar.midX, y: bar.midY)
        .concatenating(.identity)
        .shearedVertically(by: -tan(.pi / 30))
        .translatedBy(x: -bar.midX, y: -bar.midY)
      let shape = Path(roundedRect: bar, cornerRadius: height / 2).applying(transform)
      if mark.kind == .blueLine {
        context.fill(shape, with: .color(Color(palette.marker)))
      } else {
        context.fill(
          shape,
          with: .linearGradient(
            Self.rainbow, startPoint: CGPoint(x: bar.minX, y: bar.midY),
            endPoint: CGPoint(x: bar.maxX, y: bar.midY)))
      }
    }
  }

  private static let rainbow = Gradient(
    stops: [
      (0xFF00_0090, 0, 0.14), (0xFFA5_0090, 0.18, 0.30), (0xFFFF_0090, 0.34, 0.46), (0x0080_0090, 0.50, 0.62),
      (0x0000_FF90, 0.66, 0.78), (0x4C00_8290, 0.82, 1),
    ].flatMap { (color: CfRGBA, start: Double, end: Double) in
      [
        Gradient.Stop(color: Color(color), location: start),
        Gradient.Stop(color: Color(color), location: end),
      ]
    })
}

extension CGAffineTransform {
  fileprivate func shearedVertically(by shear: Double) -> CGAffineTransform {
    CGAffineTransform(a: 1, b: shear, c: 0, d: 1, tx: 0, ty: 0).concatenating(self)
  }
}
