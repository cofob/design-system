import SwiftUI

/// The lines of an edited text. All positions are numbers of characters.
struct CfRichTextLines {
  struct Line {
    let start: Int
    /// Without the line break.
    let end: Int
    var kind: CfRichTextBlock.Kind
    /// The bullet or the number at the start.
    let marker: String

    var contentStart: Int { start + marker.count }
    var isEmpty: Bool { contentStart == end }
  }

  let characters: [Character]
  private let isMarker: [Bool]
  private(set) var lines: [Line] = []

  /// - Parameter lastKind: The kind of an empty last line, which has no character with attributes.
  init(_ text: AttributedString, lastKind: CfRichTextBlock.Kind = .paragraph) {
    characters = Array(text.characters)
    var isMarker: [Bool] = []
    var kinds: [CfRichTextBlock.Kind] = []
    isMarker.reserveCapacity(characters.count)
    kinds.reserveCapacity(characters.count)
    for run in text.runs {
      let count = text.characters[run.range].count
      isMarker += Array(repeating: run.attributes.cfIsMarker, count: count)
      kinds += Array(repeating: run.attributes.cfKind, count: count)
    }
    self.isMarker = isMarker
    var start = 0
    for end in 0...characters.count where end == characters.count || characters[end] == "\n" {
      let marker = String(
        characters[start..<end].enumerated().prefix { isMarker[start + $0.offset] }.map(\.element))
      let kind = start < kinds.count ? kinds[start] : lastKind
      lines.append(Line(start: start, end: end, kind: kind, marker: marker))
      start = end + 1
    }
  }

  func index(at offset: Int) -> Int { lines.lastIndex { $0.start <= offset } ?? 0 }

  struct Repair {
    let range: Range<Int>
    let marker: String
    let kind: CfRichTextBlock.Kind
    let line: Range<Int>
  }

  /// What is missing for correct bullets and numbers.
  var repairs: [Repair] {
    var repairs: [Repair] = []
    var number = 0
    for line in lines {
      var kind = line.kind
      // A person deleted a part of the marker with Backspace.
      if kind.isList, !line.marker.isEmpty, !line.marker.hasSuffix("\t") { kind = .paragraph }
      number = kind == .orderedItem ? number + 1 : 0
      let marker = Self.marker(kind, number: number)
      if marker != line.marker || kind != line.kind {
        repairs.append(
          Repair(
            range: line.start..<line.contentStart, marker: marker, kind: kind, line: line.start..<line.end))
      }
      // The end of a line that was a line of its own.
      var offset = line.contentStart
      while offset < line.end {
        let end = (offset..<line.end).first { !isMarker[$0] } ?? line.end
        if end > offset {
          repairs.append(Repair(range: offset..<end, marker: "", kind: kind, line: line.start..<line.end))
        }
        offset = end + 1
      }
    }
    return repairs
  }

  /// The text without bullets and numbers.
  static func text(_ text: AttributedString) -> String {
    text.runs.reduce(into: "") { result, run in
      if !run.attributes.cfIsMarker { result += String(text.characters[run.range]) }
    }
  }

  static func marker(_ kind: CfRichTextBlock.Kind, number: Int) -> String {
    switch kind {
    case .bulletItem: "\u{2022}\t"
    case .orderedItem: "\(number).\t"
    default: ""
    }
  }
}

extension AttributedString {
  func cfIndex(_ offset: Int) -> Index { index(startIndex, offsetByCharacters: offset) }
  func cfRange(_ range: Range<Int>) -> Range<Index> {
    let start = cfIndex(range.lowerBound)
    return start..<index(start, offsetByCharacters: range.count)
  }
  func cfOffset(_ index: Index) -> Int { characters.distance(from: startIndex, to: index) }

  mutating func cfSetKind(_ kind: CfRichTextBlock.Kind, in range: Range<Int>) {
    // The line break has the kind of its line.
    let end = Swift.min(range.upperBound + 1, characters.count)
    guard range.lowerBound < end else { return }
    self[cfRange(range.lowerBound..<end)][CfRichTextScope.Kind.self] = kind == .paragraph ? nil : kind
  }

  /// Corrects the bullets and the numbers.
  mutating func cfRepair(lastKind: CfRichTextBlock.Kind = .paragraph) {
    let repairs = CfRichTextLines(self, lastKind: lastKind).repairs
    for repair in repairs { cfSetKind(repair.kind, in: repair.line) }
    for repair in repairs.reversed() {
      var marker = AttributedString(repair.marker, attributes: .init { $0.cfKind = repair.kind })
      marker[CfRichTextScope.Marker.self] = true
      if repair.range.isEmpty {
        insert(marker, at: cfIndex(repair.range.lowerBound))
      } else {
        replaceSubrange(cfRange(repair.range), with: marker)
      }
    }
  }
}

extension AttributeContainer {
  init(_ build: (inout AttributeContainer) -> Void) {
    self.init()
    build(&self)
  }
}

extension CfRichText {
  /// - Parameter allows: Other links become text.
  func attributed(allows: (URL) -> Bool) -> AttributedString {
    var result = AttributedString()
    for (index, block) in blocks.enumerated() {
      if index > 0 {
        result.append(AttributedString("\n", attributes: .init { $0.cfKind = blocks[index - 1].kind }))
      }
      for span in block.spans {
        let text = span.text.replacing("\n", with: " ")
        result.append(
          AttributedString(
            text,
            attributes: .init {
              $0.cfKind = block.kind
              $0.cfFormats = span.formats
              $0.link = span.link.flatMap { allows($0) ? $0 : nil }
            }))
      }
    }
    result.cfRepair(lastKind: blocks.last?.kind ?? .paragraph)
    return result
  }

  init(_ text: AttributedString) {
    let lines = CfRichTextLines(text)
    guard !lines.characters.isEmpty else {
      self.init()
      return
    }
    self.init(
      blocks: lines.lines.map { line in
        let content = text[text.cfRange(line.contentStart..<line.end)]
        return CfRichTextBlock(
          content.runs.reduce(into: []) { spans, run in
            let span = CfRichTextSpan(
              String(content.characters[run.range]), formats: run.attributes.cfFormats, link: run.link)
            if let last = spans.last, last.formats == span.formats, last.link == span.link {
              spans[spans.count - 1].text += span.text
            } else {
              spans.append(span)
            }
          }, kind: line.kind)
      })
  }
}
