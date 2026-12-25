import CofobDesign
import Foundation
import cmark_gfm

extension CfRichText {
  /// Reads Markdown for a `CfRichTextEditor`. The editor has no quotes, code blocks, tables, images, and nested lists,
  /// so only their text stays.
  public init(markdown: String) {
    let features = CfMarkdownFeatures(
      tables: false, taskLists: false, strikethrough: false, autolinks: false, footnotes: false)
    self.init(
      blocks: MarkdownNode(parsing: markdown, features: features).map { Self.blocks($0, kind: .paragraph) }
        ?? [])
  }

  private static func blocks(_ node: MarkdownNode, kind: CfRichTextBlock.Kind) -> [CfRichTextBlock] {
    switch node.kind {
    case .heading(let level, _): [CfRichTextBlock(spans(node), kind: .heading(level))]
    case .paragraph: [CfRichTextBlock(spans(node), kind: kind)]
    case .list(let start):
      node.children.flatMap { blocks($0, kind: start == nil ? .bulletItem : .orderedItem) }
    case .code(let code, _):
      (code.hasSuffix("\n") ? code.dropLast() : code[...]).split(
        separator: "\n", omittingEmptySubsequences: false
      ).map {
        CfRichTextBlock([CfRichTextSpan(String($0), formats: [.code])])
      }
    case .html(let html): [CfRichTextBlock([CfRichTextSpan(html)], kind: kind)]
    default: node.children.flatMap { blocks($0, kind: kind) }
    }
  }

  private static func spans(_ node: MarkdownNode, _ outer: CfRichTextSpan = CfRichTextSpan(""))
    -> [CfRichTextSpan]
  {
    node.children.flatMap { child -> [CfRichTextSpan] in
      var span = outer
      switch child.kind {
      case .text(let text), .inlineHTML(let text): span.text = text
      case .inlineCode(let text):
        span.text = text
        span.formats.insert(.code)
      case .softBreak, .lineBreak: span.text = " "
      case .strong:
        span.formats.insert(.bold)
        return spans(child, span)
      case .emphasis:
        span.formats.insert(.italic)
        return spans(child, span)
      case .link(let url):
        span.link = URL(string: url)
        return spans(child, span)
      default: return spans(child, span)
      }
      return [span]
    }
  }

  /// Markdown of the text. It has no empty paragraphs.
  public var markdown: String {
    var result = ""
    var number = 0
    var previous: CfRichTextBlock.Kind?
    for block in blocks {
      number = block.kind == .orderedItem ? number + 1 : 0
      let content = Self.markdown(block.spans)
      let line: String
      switch block.kind {
      case .paragraph:
        if content.isEmpty { continue }
        line = content
      case .heading(let level):
        line = String(repeating: "#", count: level) + (content.isEmpty ? "" : " \(content)")
      case .bulletItem: line = content.isEmpty ? "-" : "- \(content)"
      case .orderedItem: line = content.isEmpty ? "\(number)." : "\(number). \(content)"
      }
      if let previous {
        let isSameList = previous == block.kind && (block.kind == .bulletItem || block.kind == .orderedItem)
        result += isSameList ? "\n" : "\n\n"
      }
      result += line
      previous = block.kind
    }
    return result
  }

  /// The parser library writes the text, because it knows which characters need a backslash.
  private static func markdown(_ spans: [CfRichTextSpan]) -> String {
    guard let document = cmark_node_new(CMARK_NODE_DOCUMENT),
      let paragraph = cmark_node_new(CMARK_NODE_PARAGRAPH)
    else { return "" }
    defer { cmark_node_free(document) }
    cmark_node_append_child(document, paragraph)
    append(spans, to: paragraph)
    guard let text = cmark_render_commonmark(document, CMARK_OPT_DEFAULT, 0) else { return "" }
    defer { free(text) }
    return String(cString: text).trimmingCharacters(in: .newlines)
  }

  /// Formats that several spans have are around all of them, because `**a*b***` is correct and `**a*****b***` is not.
  private static func append(_ spans: [CfRichTextSpan], to parent: UnsafeMutablePointer<cmark_node>) {
    var rest = spans.filter { !$0.text.isEmpty }[...]
    while let first = rest.first {
      let linked = rest.prefix { $0.link == first.link }
      let bold = linked.prefix { $0.formats.contains(.bold) }
      let italic = linked.prefix { $0.formats.contains(.italic) }
      var count = 1
      if let link = first.link {
        count = linked.count
        let node = cmark_node_new(CMARK_NODE_LINK)
        cmark_node_set_url(node, link.absoluteString)
        appendTrimmed(linked.map { CfRichTextSpan($0.text, formats: $0.formats) }, in: node, to: parent)
      } else if !bold.isEmpty, bold.count >= italic.count {
        count = bold.count
        appendTrimmed(bold.map { $0.without(.bold) }, in: cmark_node_new(CMARK_NODE_STRONG), to: parent)
      } else if !italic.isEmpty {
        count = italic.count
        appendTrimmed(italic.map { $0.without(.italic) }, in: cmark_node_new(CMARK_NODE_EMPH), to: parent)
      } else {
        append(first.text, isCode: first.formats.contains(.code), to: parent)
      }
      rest = rest.dropFirst(count)
    }
  }

  private static func append(_ text: String, isCode: Bool, to parent: UnsafeMutablePointer<cmark_node>) {
    guard let node = cmark_node_new(isCode ? CMARK_NODE_CODE : CMARK_NODE_TEXT) else { return }
    cmark_node_set_literal(node, text)
    cmark_node_append_child(parent, node)
  }

  /// Markdown has no formats that start or end with a space, so the spaces go outside.
  private static func appendTrimmed(
    _ spans: [CfRichTextSpan], in node: UnsafeMutablePointer<cmark_node>?,
    to parent: UnsafeMutablePointer<cmark_node>
  ) {
    guard let node else { return }
    var spans = spans
    var before = ""
    var after = ""
    if let first = spans.first, !first.formats.contains(.code) {
      before = String(first.text.prefix { $0 == " " })
      spans[0].text.removeFirst(before.count)
    }
    if let last = spans.last, !last.formats.contains(.code) {
      after = String(last.text.reversed().prefix { $0 == " " })
      spans[spans.count - 1].text.removeLast(after.count)
    }
    if !before.isEmpty { append(before, isCode: false, to: parent) }
    if spans.contains(where: { !$0.text.isEmpty }) {
      cmark_node_append_child(parent, node)
      append(spans, to: node)
    } else {
      cmark_node_free(node)
    }
    if !after.isEmpty { append(after, isCode: false, to: parent) }
  }
}

extension CfRichTextSpan {
  fileprivate func without(_ format: CfRichTextFormat) -> CfRichTextSpan {
    CfRichTextSpan(text, formats: formats.subtracting([format]), link: link)
  }
}
