import CofobDesign
import SwiftUI

/// The settings of a `CfMarkdown` for its parts.
@MainActor
struct MarkdownOptions {
  let headingOffset: Int
  let breaks: Bool
  let hasImages: Bool
  let html: CfMarkdownHTML
  let highlight: CfCodeHighlighter?
  let copyable: Bool
  let showLanguage: Bool
  let copyLabels: CfCopyLabels
  let components: CfMarkdownComponents
  let linkProtocols: [String]
  let imageProtocols: [String]
  let transformLinkUrl: (String) -> String?
  let transformImageUrl: (String) -> String?
  let opensRelativeLinks: Bool

  func link(_ address: String) -> URL? {
    guard let address = transformLinkUrl(address), !address.isEmpty,
      MarkdownAddress.isAllowed(address, protocols: linkProtocols)
    else { return nil }
    let isOutside = MarkdownAddress.scheme(address) != nil || address.hasPrefix("#")
    return isOutside || opensRelativeLinks ? URL(string: address) : nil
  }

  func image(_ node: MarkdownNode) -> CfMarkdownImage? {
    guard hasImages, case .image(let address, let title) = node.kind,
      let address = transformImageUrl(address),
      MarkdownAddress.isAllowed(address, protocols: imageProtocols), let url = URL(string: address)
    else { return nil }
    return CfMarkdownImage(url: url, alt: node.plainText, title: title.isEmpty ? nil : title)
  }
}

struct MarkdownBlocks: View {
  let nodes: [MarkdownNode]
  let options: MarkdownOptions

  var body: some View {
    ForEach(nodes.indices, id: \.self) { index in
      // A type that contains itself needs an `AnyView`.
      AnyView(MarkdownBlock(node: nodes[index], options: options))
    }
  }

}

private struct MarkdownBlock: View {
  let node: MarkdownNode
  let options: MarkdownOptions

  @Environment(\.self) private var environment

  var body: some View {
    switch node.kind {
    case .paragraph: MarkdownParagraph(nodes: node.children, options: options)
    case .heading(let level, let id):
      let level =
        AccessibilityHeadingLevel(rawValue: UInt(min(6, max(1, level + options.headingOffset)))) ?? .h2
      CfProseHeading(
        node.children.text(options, font: CfProseHeading.font(level), weight: .semibold, in: environment),
        level: level
      )
      .cfSection(id)
    case .list(let start):
      CfProseList(ordered: start != nil, start: start ?? 1) {
        ForEach(node.children.indices, id: \.self) { index in
          let item = node.children[index]
          let blocks = CfProseItem { MarkdownBlocks(nodes: item.children, options: options) }
          if case .task(let isDone) = item.kind { blocks.cfProseTask(isDone) } else { blocks }
        }
      }
    case .quote:
      let content = MarkdownBlocks(nodes: node.children, options: options)
      if let quote = options.components.quote {
        quote(AnyView(CfProseStack { content })).cfProseBlock()
      } else {
        CfProseQuote { content }
      }
    case .code(let code, let info): MarkdownCode(code: code, info: info, options: options)
    case .rule: CfProseDivider()
    case .table(let alignments): MarkdownTable(node: node, alignments: alignments, options: options)
    case .html(let html):
      if options.html == .escape { Text(verbatim: html.trimmingCharacters(in: .whitespacesAndNewlines)) }
    case .text(let text): Text(verbatim: text)
    default: MarkdownBlocks(nodes: node.children, options: options)
    }
  }
}

private struct MarkdownCode: View {
  let code: String
  let info: String
  let options: MarkdownOptions

  var body: some View {
    let parts = info.split(separator: " ", maxSplits: 1).map(String.init)
    let content = CfMarkdownCode(
      code: code, language: parts.first, meta: parts.count > 1 ? parts[1] : nil)
    if let view = options.components.code {
      view(content).cfProseBlock()
    } else {
      let meta = MarkdownCodeMeta(content.meta ?? "")
      CfCodeBlock(
        code, language: content.language, title: meta.title,
        showLanguage: options.showLanguage && meta.title == nil, highlightLines: meta.highlightLines,
        copyable: options.copyable, copyLabels: options.copyLabels, highlight: options.highlight)
    }
  }
}

private struct MarkdownTable: View {
  let node: MarkdownNode
  let alignments: [HorizontalAlignment]
  let options: MarkdownOptions

  @Environment(\.self) private var environment

  var body: some View {
    let header = node.children.first?.children ?? []
    let columns = alignments.indices.map { index in
      CfProseColumn(
        header.indices.contains(index)
          ? header[index].children.text(options, font: \.fontSm, weight: .semibold, in: environment)
          : Text(verbatim: ""),
        alignment: alignments[index])
    }
    // A row can have fewer cells than the header.
    let cells = node.children.dropFirst().flatMap { row in
      alignments.indices.map { row.children.indices.contains($0) ? row.children[$0].children : [] }
    }
    CfProseTable(columns) {
      ForEach(cells.indices, id: \.self) { MarkdownLine(nodes: cells[$0], options: options, font: \.fontSm) }
    }
  }
}

struct MarkdownFootnotes: View {
  let notes: [MarkdownNode]
  let options: MarkdownOptions

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    CfProseDivider()
    CfProseList(ordered: true) {
      ForEach(notes.indices, id: \.self) { index in
        CfProseItem {
          MarkdownBlocks(nodes: note(index), options: options)
        }
        .id(MarkdownTarget.note(index + 1))
      }
    }
    .cfFont(\.fontSm)
    .foregroundStyle(.cf(\.textMuted))
    .accessibilityElement(children: .contain)
    .accessibilityLabel(Text("Footnotes", bundle: .module))
  }

  /// The blocks of a note with a link back to the text in the last paragraph.
  private func note(_ index: Int) -> [MarkdownNode] {
    var blocks = notes[index].children
    let link = MarkdownNode(kind: .backLink(index + 1))
    if let last = blocks.last, last.kind == .paragraph {
      blocks[blocks.count - 1].children += [MarkdownNode(kind: .text(" ")), link]
    } else {
      blocks.append(MarkdownNode(kind: .paragraph, children: [link]))
    }
    return blocks
  }
}
