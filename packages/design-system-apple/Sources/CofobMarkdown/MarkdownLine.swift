import CofobDesign
import SwiftUI

/// A paragraph. An image divides it, because it has its own size.
struct MarkdownParagraph: View {
  let nodes: [MarkdownNode]
  let options: MarkdownOptions

  var body: some View {
    // Without the HTML at its start, the text starts with a space.
    let isOmitted = { (node: MarkdownNode) in
      if case .inlineHTML = node.kind { options.html == .omit } else { false }
    }
    let nodes = nodes.first.map(isOmitted) == true ? nodes.drop(while: isOmitted).trimmed : nodes
    let parts = nodes.reduce(into: [[MarkdownNode]]()) { parts, node in
      let isImage = options.image(node) != nil
      if isImage || parts.isEmpty || parts.last?.last.flatMap({ options.image($0) }) != nil {
        parts.append([node])
      } else {
        parts[parts.count - 1].append(node)
      }
    }
    ForEach(parts.indices, id: \.self) { index in
      let part = parts[index]
      if let image = part.first.flatMap({ options.image($0) }) {
        if let view = options.components.image {
          view(image).cfProseBlock()
        } else {
          MarkdownImage(image: image).cfProseBlock()
        }
      } else if part.contains(where: { $0.kind != .softBreak && $0.kind != .lineBreak }) {
        if case .backLink(let number) = part.last?.kind {
          MarkdownBackLink(number: number, text: part.dropLast(), options: options)
        } else {
          MarkdownLine(nodes: part, options: options).modifier(
            MarkdownReference(number: part.lazy.compactMap(\.reference).first))
        }
      }
    }
  }
}

/// The end of a footnote with the link back to the text. The link is a view, because SwiftUI throws an exception when an
/// assistive app reads a link inside of a `Text` that has an `accessibilityLabel`.
private struct MarkdownBackLink: View {
  let number: Int
  let text: [MarkdownNode]
  let options: MarkdownOptions

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    HStack(alignment: .lastTextBaseline, spacing: metrics.space1) {
      if !text.isEmpty { MarkdownLine(nodes: text, options: options) }
      Link(destination: MarkdownTarget.url(MarkdownTarget.reference(number))) { Text(verbatim: "↩\u{FE0E}") }
        .buttonStyle(.cfLink())
        .accessibilityLabel(Text("Back to the text", bundle: .module))
    }
  }
}

/// The link of a footnote scrolls back to the paragraph with its number.
private struct MarkdownReference: ViewModifier {
  let number: Int?

  func body(content: Content) -> some View {
    if let number { content.id(MarkdownTarget.reference(number)) } else { content }
  }
}

extension MarkdownNode {
  fileprivate var reference: Int? {
    if case .reference(let number) = kind { number } else { children.lazy.compactMap(\.reference).first }
  }
}

/// Text with its links and marks.
struct MarkdownLine: View {
  let nodes: [MarkdownNode]
  let options: MarkdownOptions
  var font: MarkdownFont = \.fontMd

  @Environment(\.self) private var environment

  var body: some View { nodes.text(options, font: font, in: environment) }
}

typealias MarkdownFont = KeyPath<CfMetrics, CfFontSize> & Sendable

private struct MarkdownTextStyle {
  let font: MarkdownFont
  let weight: CfFontWeight
  var isBold = false
  var isItalic = false
  var isStruck = false
  var link: URL?
}

extension [MarkdownNode] {
  @MainActor
  func text(
    _ options: MarkdownOptions, font: MarkdownFont, weight: CfFontWeight = .normal,
    in environment: EnvironmentValues
  ) -> Text {
    text(options, MarkdownTextStyle(font: font, weight: weight), environment)
  }

  @MainActor
  fileprivate func text(
    _ options: MarkdownOptions, _ style: MarkdownTextStyle, _ environment: EnvironmentValues
  ) -> Text {
    reduce(nil as Text?) { result, node in
      let text = node.text(options, style, environment)
      return result.map { Text("\($0)\(text)") } ?? text
    } ?? Text(verbatim: "")
  }
}

extension MarkdownNode {
  @MainActor
  fileprivate func text(
    _ options: MarkdownOptions, _ style: MarkdownTextStyle, _ environment: EnvironmentValues
  ) -> Text {
    var style = style
    switch kind {
    case .text(let text): return leaf(text, style, environment)
    case .inlineCode(let code): return leaf(code, style, nil).cfCode()
    case .inlineHTML(let html): return leaf(options.html == .escape ? html : "", style, environment)
    case .softBreak: return Text(verbatim: options.breaks ? "\n" : " ")
    case .lineBreak: return Text(verbatim: "\n")
    case .emphasis: style.isItalic = true
    case .strong: style.isBold = true
    case .strikethrough: style.isStruck = true
    case .link(let address): style.link = options.link(address)
    case .reference(let number):
      style.link = MarkdownTarget.url(MarkdownTarget.note(number))
      return leaf("\(number)", style, nil)
        .font(.cf(\.fontXs, weight: .normal, in: environment))
        .baselineOffset(5)
    default: break
    }
    return children.text(options, style, environment)
  }

  /// - Parameter environment: The environment for the slanted letters. `nil` for text with another font.
  @MainActor
  private func leaf(_ value: String, _ style: MarkdownTextStyle, _ environment: EnvironmentValues?) -> Text {
    var string = AttributedString(value)
    string.link = style.link
    var text = Text(string)
    if style.isBold { text = text.bold() }
    if style.isItalic {
      text =
        environment.map {
          text.font(.cfItalic(style.font, weight: style.isBold ? .bold : style.weight, in: $0))
        } ?? text.italic()
    }
    if style.isStruck { text = text.strikethrough() }
    return text
  }
}

/// An image with its own size, or with the width of the text if it is larger.
private struct MarkdownImage: View {
  let image: CfMarkdownImage

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    Group {
      if image.url.scheme == "data" {
        if let picture = (try? Data(contentsOf: image.url)).flatMap(CfPlatform.image) {
          content(picture)
        } else {
          Text(verbatim: image.alt)
        }
      } else {
        AsyncImage(url: image.url) { phase in
          if let picture = phase.image {
            content(picture)
          } else if phase.error != nil {
            Text(verbatim: image.alt)
          } else {
            Color.clear.frame(height: 1)
          }
        }
      }
    }
    .help(image.title ?? "")
  }

  private func content(_ picture: Image) -> some View {
    ViewThatFits(in: .horizontal) {
      picture
      picture.resizable().scaledToFit()
    }
    .clipShape(.rect(cornerRadius: metrics.radiusLg))
    .accessibilityLabel(Text(verbatim: image.alt))
  }
}

extension ArraySlice<MarkdownNode> {
  /// The nodes without the spaces at the start.
  fileprivate var trimmed: [MarkdownNode] {
    guard let first, case .text(let text) = first.kind else { return Array(self) }
    return [MarkdownNode(kind: .text(String(text.trimmingPrefix(while: \.isWhitespace))))] + dropFirst()
  }
}
