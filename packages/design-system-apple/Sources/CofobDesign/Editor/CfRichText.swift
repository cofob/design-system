import Foundation

/// Text with formats, the value of a `CfRichTextEditor`. `CofobMarkdown` converts it from and to Markdown.
public struct CfRichText: Hashable, Sendable {
  public var blocks: [CfRichTextBlock]

  public init(blocks: [CfRichTextBlock] = []) { self.blocks = blocks }

  /// Each line of the text is a paragraph.
  public init(_ text: String) {
    blocks =
      text.isEmpty
      ? []
      : text.split(separator: "\n", omittingEmptySubsequences: false).map {
        CfRichTextBlock([CfRichTextSpan(String($0))])
      }
  }

  /// The text without formats.
  public var text: String { blocks.map(\.text).joined(separator: "\n") }

  public var html: String {
    var html = ""
    var list: String?
    for block in blocks {
      if block.kind.listTag != list {
        if let list { html += "</\(list)>" }
        list = block.kind.listTag
        if let list { html += "<\(list)>" }
      }
      html += "<\(block.kind.tag)>\(block.spans.map(\.html).joined())</\(block.kind.tag)>"
    }
    if let list { html += "</\(list)>" }
    return html
  }
}

/// One line of a `CfRichText`. Each item of a list is a block.
public struct CfRichTextBlock: Hashable, Sendable {
  public enum Kind: Hashable, Sendable, Codable {
    case paragraph
    /// The level is from 1 to 6.
    case heading(Int)
    case bulletItem, orderedItem

    var isList: Bool { listTag != nil }

    fileprivate var listTag: String? {
      switch self {
      case .bulletItem: "ul"
      case .orderedItem: "ol"
      default: nil
      }
    }

    fileprivate var tag: String {
      switch self {
      case .paragraph: "p"
      case .heading(let level): "h\(min(6, max(1, level)))"
      default: "li"
      }
    }
  }

  public var kind: Kind
  public var spans: [CfRichTextSpan]

  public init(_ spans: [CfRichTextSpan], kind: Kind = .paragraph) {
    self.spans = spans
    self.kind = kind
  }

  var text: String { spans.map(\.text).joined() }
}

/// A part of a block with the same formats.
public struct CfRichTextSpan: Hashable, Sendable {
  public var text: String
  public var formats: Set<CfRichTextFormat>
  public var link: URL?

  public init(_ text: String, formats: Set<CfRichTextFormat> = [], link: URL? = nil) {
    self.text = text
    self.formats = formats
    self.link = link
  }

  fileprivate var html: String {
    var html = Self.escape(text)
    if formats.contains(.code) { html = "<code>\(html)</code>" }
    if formats.contains(.italic) { html = "<em>\(html)</em>" }
    if formats.contains(.bold) { html = "<strong>\(html)</strong>" }
    if let link { html = "<a href=\"\(Self.escape(link.absoluteString))\">\(html)</a>" }
    return html
  }

  private static func escape(_ text: String) -> String {
    text.replacing("&", with: "&amp;").replacing("<", with: "&lt;").replacing(">", with: "&gt;")
      .replacing("\"", with: "&quot;")
  }
}

/// A format of a part of the text.
public enum CfRichTextFormat: String, Hashable, Sendable, CaseIterable {
  case bold, italic, code
}
