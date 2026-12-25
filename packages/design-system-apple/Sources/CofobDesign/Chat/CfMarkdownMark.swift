import SwiftUI

/// The marks that a person can add with the keyboard.
enum CfMarkdownMark: String, CaseIterable {
  case bold = "**"
  case italic = "*"
  case strikethrough = "~~"
  case code = "`"

  var shortcut: KeyboardShortcut {
    switch self {
    case .bold: KeyboardShortcut("b")
    case .italic: KeyboardShortcut("i")
    case .strikethrough: KeyboardShortcut("x", modifiers: [.command, .shift])
    case .code: KeyboardShortcut("m", modifiers: [.command, .shift])
    }
  }

  /// Adds the mark on both sides of the selection, or removes it. Returns the new selection.
  func toggle(in text: inout String, _ selection: Range<String.Index>) -> Range<String.Index> {
    var characters = Array(text)
    var start = text.distance(from: text.startIndex, to: selection.lowerBound)
    var end = text.distance(from: text.startIndex, to: selection.upperBound)
    // A mark next to a space has no effect in Markdown.
    while start < end, characters[start].isWhitespace { start += 1 }
    while end > start, characters[end - 1].isWhitespace { end -= 1 }
    let mark = Array(rawValue)
    let before = characters[..<start].reversed().prefix { $0 == mark[0] }.count
    let after = characters[end...].prefix { $0 == mark[0] }.count
    if isMarked(before) && isMarked(after) {
      characters.removeSubrange(end..<(end + mark.count))
      characters.removeSubrange((start - mark.count)..<start)
      start -= mark.count
      end -= mark.count
    } else {
      characters.insert(contentsOf: mark, at: end)
      characters.insert(contentsOf: mark, at: start)
      start += mark.count
      end += mark.count
    }
    text = String(characters)
    return text.index(text.startIndex, offsetBy: start)..<text.index(text.startIndex, offsetBy: end)
  }

  /// `*` does not remove a part of `**`.
  private func isMarked(_ count: Int) -> Bool {
    switch self {
    case .bold, .italic: count == 3 || count == rawValue.count
    case .strikethrough, .code: count >= rawValue.count
    }
  }
}
