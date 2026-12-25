import SwiftUI

/// The attributes that the editor keeps. The fonts and the colors come from them.
struct CfRichTextScope: AttributeScope {
  enum Kind: CodableAttributedStringKey {
    typealias Value = CfRichTextBlock.Kind
    static let name = "dev.cofob.design.block"
    static var runBoundaries: AttributedString.AttributeRunBoundaries? { .paragraph }
  }

  /// The bullet or the number of a list item. It is a part of the text, because a `TextEditor` has no lists.
  enum Marker: CodableAttributedStringKey {
    typealias Value = Bool
    static let name = "dev.cofob.design.marker"
    static let inheritedByAddedText = false
  }

  enum Bold: CodableAttributedStringKey {
    typealias Value = Bool
    static let name = "dev.cofob.design.bold"
  }

  enum Italic: CodableAttributedStringKey {
    typealias Value = Bool
    static let name = "dev.cofob.design.italic"
  }

  enum Code: CodableAttributedStringKey {
    typealias Value = Bool
    static let name = "dev.cofob.design.code"
  }

  let kind: Kind
  let marker: Marker
  let bold: Bold
  let italic: Italic
  let code: Code
  let link: AttributeScopes.FoundationAttributes.LinkAttribute
  let font: AttributeScopes.SwiftUIAttributes.FontAttribute
  let foregroundColor: AttributeScopes.SwiftUIAttributes.ForegroundColorAttribute
  let backgroundColor: AttributeScopes.SwiftUIAttributes.BackgroundColorAttribute
  let underlineStyle: AttributeScopes.SwiftUIAttributes.UnderlineStyleAttribute
}

extension AttributeContainer {
  var cfKind: CfRichTextBlock.Kind {
    get { self[CfRichTextScope.Kind.self] ?? .paragraph }
    set { self[CfRichTextScope.Kind.self] = newValue == .paragraph ? nil : newValue }
  }

  var cfFormats: Set<CfRichTextFormat> {
    get {
      var formats: Set<CfRichTextFormat> = []
      if self[CfRichTextScope.Bold.self] == true { formats.insert(.bold) }
      if self[CfRichTextScope.Italic.self] == true { formats.insert(.italic) }
      if self[CfRichTextScope.Code.self] == true { formats.insert(.code) }
      return formats
    }
    set {
      self[CfRichTextScope.Bold.self] = newValue.contains(.bold) ? true : nil
      self[CfRichTextScope.Italic.self] = newValue.contains(.italic) ? true : nil
      self[CfRichTextScope.Code.self] = newValue.contains(.code) ? true : nil
    }
  }

  var cfIsMarker: Bool { self[CfRichTextScope.Marker.self] == true }
}

/// The fonts and the colors of the formats.
struct CfRichTextLook: Hashable, Sendable {
  private struct Key: Hashable {
    let level: Int
    let formats: Set<CfRichTextFormat>
  }

  private var fonts: [Key: Font] = [:]
  private let text: Color
  private let heading: Color
  private let marker: Color
  private let link: Color
  private let code: Color

  @MainActor init(size: CfControlSize, in environment: EnvironmentValues) {
    let palette = environment.cfPalette
    text = Color(palette.text)
    heading = Color(palette.textStrong)
    marker = Color(palette.textMuted)
    link = Color(palette.accent)
    code = Color(palette.surfaceMuted)
    let tokens: [KeyPath<CfMetrics, CfFontSize> & Sendable] = [
      size.font, \.font2xl, \.fontXl, \.fontLg, \.fontMd,
    ]
    for (level, token) in tokens.enumerated() {
      let base: CfFontWeight = level == 0 ? .normal : .semibold
      fonts[Key(level: level, formats: [])] = .cf(token, weight: base, in: environment)
      fonts[Key(level: level, formats: [.bold])] = .cf(token, weight: .bold, in: environment)
      fonts[Key(level: level, formats: [.italic])] = .cfItalic(token, weight: base, in: environment)
      fonts[Key(level: level, formats: [.bold, .italic])] = .cfItalic(token, weight: .bold, in: environment)
      for formats: Set<CfRichTextFormat> in [[], [.bold], [.italic], [.bold, .italic]] {
        let mono = Font.cfMono(
          token, weight: level > 0 || formats.contains(.bold) ? .semibold : .regular, scale: 0.9,
          in: environment)
        fonts[Key(level: level, formats: formats.union([.code]))] =
          formats.contains(.italic) ? mono.italic() : mono
      }
    }
  }

  func font(_ kind: CfRichTextBlock.Kind, _ formats: Set<CfRichTextFormat>) -> Font? {
    if case .heading(let level) = kind { return fonts[Key(level: min(4, max(1, level)), formats: formats)] }
    return fonts[Key(level: 0, formats: formats)]
  }

  func color(_ kind: CfRichTextBlock.Kind, isMarker: Bool, isLink: Bool) -> Color {
    if isMarker { return marker }
    if isLink { return link }
    if case .heading = kind { return heading }
    return text
  }

  func background(_ formats: Set<CfRichTextFormat>) -> Color? { formats.contains(.code) ? code : nil }

  /// The same look for a `Text`.
  func styled(_ source: AttributedString) -> AttributedString {
    var result = source
    for run in source.runs {
      let kind = run.attributes.cfKind
      let formats = run.attributes.cfFormats
      let isMarker = run.attributes.cfIsMarker
      result[run.range].font = font(kind, isMarker ? [] : formats)
      result[run.range].foregroundColor = color(kind, isMarker: isMarker, isLink: run.link != nil)
      result[run.range].backgroundColor = background(formats)
      result[run.range].underlineStyle = run.link == nil ? nil : .single
    }
    return result
  }
}

struct CfRichTextFormatting: AttributedTextFormattingDefinition {
  typealias Scope = CfRichTextScope
  let look: CfRichTextLook

  var body: some AttributedTextFormattingDefinition<CfRichTextScope> {
    FontRule(look: look)
    ColorRule(look: look)
    BackgroundRule(look: look)
    UnderlineRule()
  }

  private struct FontRule: AttributedTextValueConstraint {
    typealias Scope = CfRichTextScope
    typealias AttributeKey = AttributeScopes.SwiftUIAttributes.FontAttribute
    let look: CfRichTextLook

    func constrain(_ container: inout Attributes) {
      var formats: Set<CfRichTextFormat> = []
      if container[CfRichTextScope.Marker.self] != true {
        if container[CfRichTextScope.Bold.self] == true { formats.insert(.bold) }
        if container[CfRichTextScope.Italic.self] == true { formats.insert(.italic) }
        if container[CfRichTextScope.Code.self] == true { formats.insert(.code) }
      }
      container.font = look.font(container[CfRichTextScope.Kind.self] ?? .paragraph, formats)
    }
  }

  private struct ColorRule: AttributedTextValueConstraint {
    typealias Scope = CfRichTextScope
    typealias AttributeKey = AttributeScopes.SwiftUIAttributes.ForegroundColorAttribute
    let look: CfRichTextLook

    func constrain(_ container: inout Attributes) {
      container.foregroundColor = look.color(
        container[CfRichTextScope.Kind.self] ?? .paragraph,
        isMarker: container[CfRichTextScope.Marker.self] == true, isLink: container.link != nil)
    }
  }

  private struct BackgroundRule: AttributedTextValueConstraint {
    typealias Scope = CfRichTextScope
    typealias AttributeKey = AttributeScopes.SwiftUIAttributes.BackgroundColorAttribute
    let look: CfRichTextLook

    func constrain(_ container: inout Attributes) {
      container.backgroundColor = look.background(container[CfRichTextScope.Code.self] == true ? [.code] : [])
    }
  }

  private struct UnderlineRule: AttributedTextValueConstraint {
    typealias Scope = CfRichTextScope
    typealias AttributeKey = AttributeScopes.SwiftUIAttributes.UnderlineStyleAttribute

    func constrain(_ container: inout Attributes) {
      container.underlineStyle = container.link == nil ? nil : .single
    }
  }
}
