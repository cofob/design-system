import CofobDesign
import SwiftUI

/// Markdown with the components of the design system: `CfMarkdown("Run `npm ci` **first**.")`.
///
/// The headings have IDs. A link to one of them scrolls to it, and `cfMarkdownHeadings` gives them for a
/// `CfTableOfContents`. The package has a highlighter only for commands, `cfTokenizeBash`.
public struct CfMarkdown: View {
  let source: String
  let size: CfProseSize
  let inline: Bool
  let idPrefix: String
  let features: CfMarkdownFeatures
  let options: MarkdownOptions
  let onLinkClick: ((String) -> Void)?

  @Environment(\.openURL) private var openURL
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var cache = MarkdownCache()

  /// - Parameters:
  ///   - inline: Shows only the text in one paragraph, for a title or a short message.
  ///   - headingOffset: Adds to the level of each heading.
  ///   - idPrefix: The start of the IDs of the headings. Links in the text do not have it.
  ///   - breaks: A new line in the source is a new line in the text.
  ///   - highlight: Splits code into tokens with colors.
  ///   - linkProtocols: A link with another protocol becomes text.
  ///   - transformLinkUrl: Changes an address before the check. `nil` removes the link.
  ///   - onLinkClick: Opens a link. Without it the OS opens it, and a relative link becomes text.
  public init(
    _ source: String, size: CfProseSize = .narrow, inline: Bool = false, headingOffset: Int = 0,
    idPrefix: String = "", breaks: Bool = false, features: CfMarkdownFeatures = CfMarkdownFeatures(),
    html: CfMarkdownHTML = .escape, highlight: CfCodeHighlighter? = nil, copyable: Bool = true,
    showLanguage: Bool = true, copyLabels: CfCopyLabels = CfCopyLabels(),
    components: CfMarkdownComponents = CfMarkdownComponents(),
    linkProtocols: [String] = ["http", "https", "mailto", "tel"],
    imageProtocols: [String] = ["http", "https"],
    transformLinkUrl: @escaping (String) -> String? = { $0 },
    transformImageUrl: @escaping (String) -> String? = { $0 }, onLinkClick: ((String) -> Void)? = nil
  ) {
    self.source = source
    self.size = size
    self.inline = inline
    self.idPrefix = idPrefix
    self.features = features
    self.onLinkClick = onLinkClick
    options = MarkdownOptions(
      headingOffset: headingOffset, breaks: breaks, hasImages: features.images, html: html,
      highlight: highlight, copyable: copyable, showLanguage: showLanguage, copyLabels: copyLabels,
      components: components, linkProtocols: linkProtocols, imageProtocols: imageProtocols,
      transformLinkUrl: transformLinkUrl, transformImageUrl: transformImageUrl,
      opensRelativeLinks: onLinkClick != nil)
  }

  public var body: some View {
    let document = cache.document(source, features: features, idPrefix: idPrefix)
    // The proxy also finds the scroll view around the text.
    ScrollViewReader { reader in
      Group {
        if inline {
          MarkdownLine(nodes: document.blocks.inlineNodes, options: options).modifier(CfTextMarks())
        } else {
          CfProse(size: size) {
            MarkdownBlocks(nodes: document.blocks, options: options)
            if !document.footnotes.isEmpty { MarkdownFootnotes(notes: document.footnotes, options: options) }
          }
        }
      }
      .environment(
        \.openURL,
        OpenURLAction { url in
          if let id = MarkdownTarget.id(of: url, idPrefix: idPrefix) {
            withAnimation(reduceMotion ? nil : .cfNormal) { reader.scrollTo(id, anchor: .top) }
          } else if let onLinkClick {
            onLinkClick(url.absoluteString)
          } else {
            openURL(url)
          }
          return .handled
        })
    }
  }
}

/// Keeps the parsed text, because a view renders more often than its text changes.
private final class MarkdownCache {
  private var key: (source: String, features: CfMarkdownFeatures, idPrefix: String)?
  private var document: MarkdownDocument?

  func document(_ source: String, features: CfMarkdownFeatures, idPrefix: String) -> MarkdownDocument {
    if let document, let key, key == (source, features, idPrefix) { return document }
    let document = MarkdownDocument(source, features: features, idPrefix: idPrefix)
    self.document = document
    key = (source, features, idPrefix)
    return document
  }
}

/// The addresses of the links inside the text.
enum MarkdownTarget {
  static func note(_ number: Int) -> String { "cf-note-\(number)" }
  static func reference(_ number: Int) -> String { "cf-reference-\(number)" }
  static func url(_ id: String) -> URL { URL(string: "cf-markdown:\(id)")! }

  /// The view that a link inside the text scrolls to.
  static func id(of url: URL, idPrefix: String) -> String? {
    if url.scheme == "cf-markdown" { return String(url.absoluteString.dropFirst("cf-markdown:".count)) }
    let text = url.absoluteString
    guard text.hasPrefix("#") else { return nil }
    return idPrefix + (text.dropFirst().removingPercentEncoding ?? String(text.dropFirst()))
  }
}

extension [MarkdownNode] {
  /// All paragraphs in one line of text.
  fileprivate var inlineNodes: [MarkdownNode] {
    flatMap { node -> [[MarkdownNode]] in node.lines }
      .reduce(into: []) { all, line in
        if !all.isEmpty { all.append(MarkdownNode(kind: .text(" "))) }
        all += line
      }
  }
}

extension MarkdownNode {
  fileprivate var lines: [[MarkdownNode]] {
    switch kind {
    case .paragraph, .heading, .cell: [children]
    default: children.flatMap(\.lines)
    }
  }
}
