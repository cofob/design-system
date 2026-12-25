import Foundation
import SwiftUI
import cmark_gfm
import cmark_gfm_extensions

/// A node of a parsed text.
struct MarkdownNode {
  enum Kind: Equatable {
    case document, paragraph, item, quote, rule, row, cell
    case heading(level: Int, id: String)
    case list(start: Int?)
    case task(isDone: Bool)
    case code(String, info: String)
    case table([HorizontalAlignment])
    case html(String)
    case footnote(label: String)
    // In a line of text.
    case text(String)
    case inlineCode(String)
    case inlineHTML(String)
    case softBreak, lineBreak, emphasis, strong, strikethrough
    case link(String)
    case image(url: String, title: String)
    /// The number of the footnote.
    case reference(Int)
    case backLink(Int)
  }

  var kind: Kind
  var children: [MarkdownNode] = []

  var plainText: String {
    switch kind {
    case .text(let text), .inlineCode(let text): text
    case .softBreak, .lineBreak: " "
    default: children.map(\.plainText).joined()
    }
  }
}

/// A parsed text with the IDs of its headings.
struct MarkdownDocument {
  private(set) var blocks: [MarkdownNode] = []
  /// The used footnotes in the order of the text.
  private(set) var footnotes: [MarkdownNode] = []
  /// All headings, also the ones in quotes and lists.
  private(set) var headings: [CfMarkdownHeading] = []

  init(_ source: String, features: CfMarkdownFeatures, idPrefix: String = "") {
    let nodes = MarkdownNode(parsing: source, features: features)?.children ?? []
    for node in nodes {
      if case .footnote = node.kind { footnotes.append(node) } else { blocks.append(node) }
    }
    var ids: Set<String> = []
    blocks = blocks.map { addIDs(to: $0, prefix: idPrefix, ids: &ids) }
  }

  /// Gives each heading an ID.
  private mutating func addIDs(to node: MarkdownNode, prefix: String, ids: inout Set<String>) -> MarkdownNode
  {
    var node = node
    if case .heading(let level, _) = node.kind {
      let text = node.plainText.split(whereSeparator: \.isWhitespace).joined(separator: " ")
      let slug = Self.slug(text)
      var id = slug
      var number = 0
      while !ids.insert(id).inserted {
        number += 1
        id = "\(slug)-\(number)"
      }
      node.kind = .heading(level: level, id: prefix + id)
      headings.append(CfMarkdownHeading(id: prefix + id, level: level, text: text))
    } else {
      node.children = node.children.map { addIDs(to: $0, prefix: prefix, ids: &ids) }
    }
    return node
  }

  /// The IDs of GitHub.
  private static func slug(_ text: String) -> String {
    let slug = text.lowercased()
      .replacing(/[^\p{L}\p{M}\p{N}\p{Pc}\s-]/, with: "")
      .replacing(/\s+/, with: "-")
    return slug.isEmpty ? "section" : slug
  }
}

extension MarkdownNode {
  /// A text with more levels becomes plain text, so that it cannot overflow the stack.
  private static let maxDepth = 40

  init?(parsing source: String, features: CfMarkdownFeatures) {
    cmark_gfm_core_extensions_ensure_registered()
    let options = CMARK_OPT_VALIDATE_UTF8 | (features.footnotes ? CMARK_OPT_FOOTNOTES : 0)
    guard let parser = cmark_parser_new(options) else { return nil }
    defer { cmark_parser_free(parser) }
    let extensions = [
      ("table", features.tables), ("tasklist", features.taskLists), ("strikethrough", features.strikethrough),
      ("autolink", features.autolinks),
    ]
    for (name, isOn) in extensions where isOn {
      cmark_parser_attach_syntax_extension(parser, cmark_find_syntax_extension(name))
    }
    cmark_parser_feed(parser, source, source.utf8.count)
    guard let root = cmark_parser_finish(parser) else { return nil }
    defer { cmark_node_free(root) }
    cmark_consolidate_text_nodes(root)
    self = Self.read(root, depth: 0)
  }

  private static func read(_ node: UnsafeMutablePointer<cmark_node>, depth: Int) -> MarkdownNode {
    guard depth < maxDepth else { return MarkdownNode(kind: .text(plainText(of: node))) }
    var children: [MarkdownNode] = []
    var child = cmark_node_first_child(node)
    while let current = child {
      children.append(read(current, depth: depth + 1))
      child = cmark_node_next(current)
    }
    return MarkdownNode(kind: kind(of: node), children: children)
  }

  private static func kind(of node: UnsafeMutablePointer<cmark_node>) -> Kind {
    let literal = string(cmark_node_get_literal(node))
    let type = cmark_node_get_type(node)
    // These types have no name.
    if type == CMARK_NODE_FOOTNOTE_DEFINITION { return .footnote(label: literal) }
    if type == CMARK_NODE_FOOTNOTE_REFERENCE { return Int(literal).map { .reference($0) } ?? .text(literal) }
    switch String(cString: cmark_node_get_type_string(node)) {
    case "paragraph": return .paragraph
    case "heading": return .heading(level: Int(cmark_node_get_heading_level(node)), id: "")
    case "list":
      let isOrdered = cmark_node_get_list_type(node) == CMARK_ORDERED_LIST
      return .list(start: isOrdered ? Int(cmark_node_get_list_start(node)) : nil)
    case "item": return .item
    case "tasklist": return .task(isDone: cmark_gfm_extensions_get_tasklist_item_checked(node))
    case "block_quote": return .quote
    case "code_block":
      return .code(
        literal.hasSuffix("\n") ? String(literal.dropLast()) : literal,
        info: string(cmark_node_get_fence_info(node)))
    case "thematic_break": return .rule
    case "table": return .table(alignments(of: node))
    case "table_header", "table_row": return .row
    case "table_cell": return .cell
    case "html_block": return .html(literal)
    case "text": return .text(literal)
    case "code": return .inlineCode(literal)
    case "html_inline": return .inlineHTML(literal)
    case "softbreak": return .softBreak
    case "linebreak": return .lineBreak
    case "emph": return .emphasis
    case "strong": return .strong
    case "strikethrough": return .strikethrough
    case "link": return .link(string(cmark_node_get_url(node)))
    case "image":
      return .image(url: string(cmark_node_get_url(node)), title: string(cmark_node_get_title(node)))
    default: return .document
    }
  }

  private static func alignments(of table: UnsafeMutablePointer<cmark_node>) -> [HorizontalAlignment] {
    let count = Int(cmark_gfm_extensions_get_table_columns(table))
    guard let values = cmark_gfm_extensions_get_table_alignments(table) else {
      return Array(repeating: .leading, count: count)
    }
    return (0..<count).map {
      switch UnicodeScalar(values[$0]) {
      case "c": .center
      case "r": .trailing
      default: .leading
      }
    }
  }

  private static func string(_ text: UnsafePointer<CChar>?) -> String {
    text.map { String(cString: $0) } ?? ""
  }

  /// Without recursion, because the parts of a line have no limit for their depth.
  private static func plainText(of node: UnsafeMutablePointer<cmark_node>) -> String {
    guard let iterator = cmark_iter_new(node) else { return "" }
    defer { cmark_iter_free(iterator) }
    var text = ""
    while true {
      let event = cmark_iter_next(iterator)
      if event == CMARK_EVENT_DONE { return text }
      if event == CMARK_EVENT_ENTER { text += string(cmark_node_get_literal(cmark_iter_get_node(iterator))) }
    }
  }
}
