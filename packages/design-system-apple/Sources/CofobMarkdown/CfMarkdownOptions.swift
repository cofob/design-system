import CofobDesign
import SwiftUI

/// The parts of the syntax that an app can turn off. Without `images`, the alternative text replaces an image.
public struct CfMarkdownFeatures: Equatable, Sendable {
  public var tables: Bool
  public var taskLists: Bool
  public var strikethrough: Bool
  public var autolinks: Bool
  public var footnotes: Bool
  public var images: Bool

  public init(
    tables: Bool = true, taskLists: Bool = true, strikethrough: Bool = true, autolinks: Bool = true,
    footnotes: Bool = true, images: Bool = true
  ) {
    self.tables = tables
    self.taskLists = taskLists
    self.strikethrough = strikethrough
    self.autolinks = autolinks
    self.footnotes = footnotes
    self.images = images
  }
}

/// What happens with HTML in the text. It is never rendered.
public enum CfMarkdownHTML: String, Sendable, CaseIterable {
  case escape, omit
}

/// An image in Markdown. The URL has an allowed protocol.
public struct CfMarkdownImage: Equatable, Sendable {
  public let url: URL
  public let alt: String
  public let title: String?
}

/// A code block in Markdown.
public struct CfMarkdownCode: Equatable, Sendable {
  public let code: String
  public let language: String?
  /// The text after the language.
  public let meta: String?
}

/// Own views for some parts of a `CfMarkdown`:
///
/// ```swift
/// CfMarkdownComponents().quote { content in CfAlert(tone: .warning) { content } }
/// ```
@MainActor
public struct CfMarkdownComponents {
  var image: ((CfMarkdownImage) -> AnyView)?
  var quote: ((AnyView) -> AnyView)?
  var code: ((CfMarkdownCode) -> AnyView)?

  public nonisolated init() {}

  /// Without this, `AsyncImage` loads the image.
  public func image(@ViewBuilder _ content: @escaping (CfMarkdownImage) -> some View) -> Self {
    var copy = self
    copy.image = { AnyView(content($0)) }
    return copy
  }

  public func quote(@ViewBuilder _ content: @escaping (AnyView) -> some View) -> Self {
    var copy = self
    copy.quote = { AnyView(content($0)) }
    return copy
  }

  public func code(@ViewBuilder _ content: @escaping (CfMarkdownCode) -> some View) -> Self {
    var copy = self
    copy.code = { AnyView(content($0)) }
    return copy
  }
}

/// A heading of a Markdown text, for a `CfTableOfContents`.
public struct CfMarkdownHeading: Equatable, Sendable {
  public let id: String
  public let level: Int
  public let text: String
}

/// The headings with the IDs that `CfMarkdown` gives them.
public func cfMarkdownHeadings(
  _ source: String, features: CfMarkdownFeatures = CfMarkdownFeatures(), idPrefix: String = ""
) -> [CfMarkdownHeading] {
  MarkdownDocument(source, features: features, idPrefix: idPrefix).headings
}

// MARK: Addresses

enum MarkdownAddress {
  /// The text without the characters that a browser ignores. With them, `java\nscript:` is a protocol.
  private static func compact(_ url: String) -> String {
    let ignored: [ClosedRange<UInt32>] = [
      0...0x20, 0x7F...0xA0, 0xAD...0xAD, 0x200B...0x200F, 0x2028...0x202F, 0x2060...0x206F, 0xFEFF...0xFEFF,
    ]
    var scalars = String.UnicodeScalarView()
    scalars.append(
      contentsOf: url.unicodeScalars.filter { scalar in !ignored.contains { $0.contains(scalar.value) } })
    return String(scalars)
  }

  /// The text before a colon, or nil for a relative address.
  static func scheme(_ url: String) -> String? {
    compact(url).prefixMatch(of: /([^:\/?#\\]*):/).map { String($0.1).lowercased() }
  }

  static func isAllowed(_ url: String, protocols: [String]) -> Bool {
    if compact(url).prefixMatch(of: /[\\\/]{2}/) != nil {
      return protocols.contains("https") || protocols.contains("http")
    }
    guard let scheme = scheme(url) else { return true }
    return protocols.contains { $0.lowercased() == scheme }
  }
}

/// The text after the language of a code block, such as `title="app.swift" {1,4-6}`.
struct MarkdownCodeMeta: Equatable {
  let title: String?
  let highlightLines: Set<Int>

  init(_ meta: String) {
    let title = meta.firstMatch(of: /(?:^|\s)title=(?:"([^"]*)"|'([^']*)')/)
    self.title = title.flatMap { $0.1 ?? $0.2 }.map(String.init)
    let ranges = meta.firstMatch(of: /(?:^|\s)\{([\d,\s\-]+)\}/)?.1.split(separator: ",") ?? []
    highlightLines = ranges.reduce(into: []) { lines, range in
      let numbers = range.split(separator: "-").compactMap { Int($0.trimmingCharacters(in: .whitespaces)) }
      guard let first = numbers.first, let last = numbers.last, first <= last else { return }
      // A wrong range must not fill the memory.
      lines.formUnion(first...min(last, first + 10_000))
    }
  }
}
