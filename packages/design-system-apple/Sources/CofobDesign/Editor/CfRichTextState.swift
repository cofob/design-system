import SwiftUI

/// The text of a `CfRichTextEditor` with the commands for it.
@MainActor @Observable
public final class CfRichTextState {
  /// A change of the person that the editor did not check yet.
  private struct Change {
    let text: AttributedString
    let selection: AttributedTextSelection
    /// Undo or redo made the change.
    let undoes: Bool?
  }

  private(set) var attributed: AttributedString
  var selection = AttributedTextSelection()
  public private(set) var canUndo = false
  public private(set) var canRedo = false

  private let linkProtocols: Set<String>
  @ObservationIgnored private var change: Change?
  /// Changes with each change of the person.
  private(set) var changes = 0
  /// Texts between a change of the person and the correction of the bullets. The OS has a step for them.
  @ObservationIgnored private var unfinished: Set<String> = []
  @ObservationIgnored weak var undoManager: UndoManager? { didSet { updateHistory() } }
  /// On the Mac, the `TextEditor` has all steps.
  @ObservationIgnored private let history = CfPlatform.hasTextHistory ? nil : CfRichTextHistory()
  /// The correction of a change of the person is not a step of its own.
  @ObservationIgnored private var isCorrecting = false

  /// - Parameter linkProtocols: Other links become text.
  public init(
    _ value: CfRichText = CfRichText(), linkProtocols: Set<String> = ["http", "https", "mailto", "tel"]
  ) {
    self.linkProtocols = linkProtocols
    attributed = value.attributed { linkProtocols.contains($0.scheme?.lowercased() ?? "") }
    undoManager = history?.manager
  }

  // MARK: Value

  public var value: CfRichText {
    get { CfRichText(attributed) }
    set {
      attributed = newValue.attributed(allows: allows)
      selection = AttributedTextSelection(insertionPoint: attributed.endIndex)
      change = nil
    }
  }

  /// The text without formats.
  public var text: String {
    CfRichTextLines.text(attributed)
  }

  /// Replaces the selection with a text that has the formats of the text before it.
  public func insert(_ text: String) {
    edit { $0.replaceSelection(&$1, withCharacters: text) }
  }

  /// Replaces the selection.
  public func insert(_ value: CfRichText) {
    let blocks = value.blocks
    guard !blocks.isEmpty else { return }
    let lines = CfRichTextLines(attributed, lastKind: typedKind)
    let line = lines.lines[lines.index(at: selectedRange.lowerBound)]
    // Text goes into a line that exists. An empty line takes the kind of the new text.
    var kinds = blocks.map(\.kind)
    if !line.isEmpty { kinds[0] = line.kind }
    var inserted = AttributedString()
    for (index, block) in blocks.enumerated() {
      if index > 0 { inserted.append(AttributedString("\n")) }
      for span in block.spans {
        var attributes = AttributeContainer()
        attributes.cfFormats = span.formats
        attributes.link = span.link.flatMap { allows($0) ? $0 : nil }
        inserted.append(AttributedString(span.text.replacing("\n", with: " "), attributes: attributes))
      }
    }
    let first = lines.index(at: selectedRange.lowerBound)
    edit { text, selection in
      text.replaceSelection(&selection, with: inserted)
      let lines = CfRichTextLines(text).lines
      text.transform(updating: &selection) { text in
        for (index, kind) in kinds.enumerated() {
          let line = lines[first + index]
          text.cfSetKind(kind, in: line.start..<line.end)
        }
        text.cfRepair(lastKind: lines.count == first + kinds.count ? kinds.last ?? .paragraph : .paragraph)
      }
    }
  }

  // MARK: Formats

  /// The selected text or the next character has the format.
  public func isActive(_ format: CfRichTextFormat) -> Bool {
    let formats = selectedAttributes.map(\.cfFormats)
    return !formats.isEmpty && formats.allSatisfy { $0.contains(format) }
  }

  public func toggle(_ format: CfRichTextFormat) {
    let isOn = !isActive(format)
    edit { text, selection in
      text.transformAttributes(in: &selection) { attributes in
        if isOn { attributes.cfFormats.insert(format) } else { attributes.cfFormats.remove(format) }
      }
    }
  }

  /// The kind of the line with the cursor. A new value changes all selected lines.
  public var kind: CfRichTextBlock.Kind {
    get {
      let lines = CfRichTextLines(attributed, lastKind: typedKind)
      return lines.lines[lines.index(at: selectedRange.lowerBound)].kind
    }
    set {
      let range = selectedRange
      let old = CfRichTextLines(attributed, lastKind: typedKind)
      let selected = old.lines[old.index(at: range.lowerBound)...old.index(at: range.upperBound)]
      edit { text, selection in
        let isLast = range.upperBound >= old.lines.last?.start ?? 0
        text.transform(updating: &selection) { text in
          for line in selected { text.cfSetKind(newValue, in: line.start..<line.end) }
          text.cfRepair(lastKind: isLast ? newValue : .paragraph)
        }
        // An empty line has no character, so the next one gets the kind.
        if case .insertionPoint(let index) = selection.indices(in: text) {
          var typing = selection.typingAttributes(in: text)
          typing.cfKind = newValue
          selection = AttributedTextSelection(insertionPoint: index, typingAttributes: typing)
        }
      }
    }
  }

  func toggleKind(_ kind: CfRichTextBlock.Kind) { self.kind = self.kind == kind ? .paragraph : kind }

  /// The address of the link at the cursor or in the selection.
  public var link: URL? {
    let range = linkRange
    guard !range.isEmpty else { return nil }
    return attributed[attributed.cfRange(range)].runs.first { $0.link != nil }?.link
  }

  /// Makes the selected text a link, or removes the link. Without a selection, it changes the link at the cursor or
  /// inserts the address.
  /// - Returns: False if the editor does not allow the address.
  @discardableResult public func setLink(_ url: URL?) -> Bool {
    if let url, !allows(url) { return false }
    let range = linkRange
    if !range.isEmpty {
      edit { text, selection in
        text.transform(updating: &selection) { $0[$0.cfRange(range)].link = url }
      }
    } else if let url {
      insert(CfRichText(blocks: [CfRichTextBlock([CfRichTextSpan(url.absoluteString, link: url)])]))
    }
    return true
  }

  func allows(_ url: URL) -> Bool { linkProtocols.contains(url.scheme?.lowercased() ?? "") }

  // MARK: History

  public func undo() { undoManager?.undo() }
  public func redo() { undoManager?.redo() }

  func connectHistory(to text: UndoManager?) {
    if let text { history?.connect(to: text, of: self) }
  }

  func updateHistory() {
    canUndo = undoManager?.canUndo ?? false
    canRedo = undoManager?.canRedo ?? false
  }

  var step: CfRichTextHistory.Step { CfRichTextHistory.Step(text: attributed, selection: selection) }

  func restore(_ step: CfRichTextHistory.Step) {
    change = nil
    attributed = step.text
    selection = step.selection
  }

  /// Adds a step if the change is more than a new cursor.
  private func addStep(from old: CfRichTextHistory.Step) {
    guard let history, old.text != attributed else { return }
    // A typed text without a new line.
    let before = Array(old.text.characters)
    let after = Array(attributed.characters)
    let start = zip(before, after).prefix { $0 == $1 }.count
    let inserted = after.dropFirst(start).prefix(max(0, after.count - before.count))
    let isTyped =
      !inserted.isEmpty && !inserted.contains("\n") && before[start...] == after[inserted.endIndex...]
    history.add(old, typed: isTyped ? start..<inserted.endIndex : nil, to: self)
    updateHistory()
  }

  // MARK: Input

  /// Takes the text of the `TextEditor`.
  func write(_ text: AttributedString) {
    let old = attributed
    attributed = text
    guard !old.characters.elementsEqual(text.characters) else { return }
    let undoes: Bool? =
      undoManager?.isUndoing == true ? true : undoManager?.isRedoing == true ? false : nil
    change = Change(
      text: change?.text ?? old, selection: change?.selection ?? selection, undoes: undoes)
    changes += 1
  }

  /// Corrects the text after a change of the person. The `TextEditor` ignores a correction that comes in `write`.
  func finishChange(maxLength: Int?) {
    updateHistory()
    guard let change else { return }
    self.change = nil
    let old = CfRichTextHistory.Step(text: change.text, selection: change.selection)
    if let undoes = change.undoes {
      // The step before was the change of the person, and this one was only the correction.
      if unfinished.contains(String(attributed.characters)) {
        // Not inside of the update of the view, where the text view reports the new text too late.
        Task {
          if undoes, canUndo { undo() }
          if !undoes, canRedo { redo() }
        }
      }
      return
    }
    let written = attributed
    if let maxLength,
      CfRichTextLines.text(written).count > max(maxLength, CfRichTextLines.text(change.text).count)
    {
      attributed = change.text
      selection = change.selection
    } else {
      let typed = step
      isCorrecting = true
      let isShortcut = correct(change)
      isCorrecting = false
      // The first undo after a shortcut brings its characters back.
      if isShortcut {
        history?.add(old, to: self)
        history?.add(typed, to: self)
        updateHistory()
        return
      }
      addStep(from: old)
    }
    if attributed != written {
      if unfinished.count > 1000 { unfinished = [] }
      unfinished.insert(String(written.characters))
    }
  }

  /// - Returns: True if the text at the start of a line changed the kind of the line.
  private func correct(_ change: Change) -> Bool {
    let old = CfRichTextLines(change.text)
    let new = CfRichTextLines(attributed)
    let start = zip(old.characters, new.characters).prefix { $0 == $1 }.count
    let shorter = min(old.characters.count, new.characters.count) - start
    let end = zip(old.characters.reversed(), new.characters.reversed()).prefix { $0 == $1 }.count
    let tail = min(shorter, end)
    let inserted = new.characters[start..<(new.characters.count - tail)]
    let removed = old.characters.count - tail - start
    let insertedEnd = start + inserted.count
    let index = new.index(at: start)
    let line = new.lines[index]

    if removed == 0, inserted == ["\n"], insertedEnd == new.characters.count || index + 1 < new.lines.count {
      let next = new.lines[index + 1]
      if line.kind.isList, line.isEmpty, next.isEmpty || next.kind == line.kind, !line.marker.isEmpty,
        next.start == next.end
      {
        // Return in an empty item ends the list.
        edit { text, selection in
          text.removeSubrange(text.cfRange(line.start..<insertedEnd))
          self.setKind(.paragraph, at: line.start, text: &text, selection: &selection)
        }
        return false
      }
      if case .heading = line.kind, next.start == next.end {
        edit { text, selection in
          self.setKind(.paragraph, at: next.start, text: &text, selection: &selection)
        }
        return false
      }
    }
    if inserted == [" "], line.kind == .paragraph,
      let kind = Self.shortcut(String(new.characters[line.start..<start]))
    {
      edit { text, selection in
        text.removeSubrange(text.cfRange(line.start..<insertedEnd))
        self.setKind(kind, at: line.start, text: &text, selection: &selection)
      }
      return true
    }
    // A new empty last line has no character with the kind of the list.
    let last = new.lines[new.lines.count - 1]
    let continues =
      last.start == last.end && inserted.last == "\n" && insertedEnd == new.characters.count
      && new.lines.count > 1
      && new.lines[new.lines.count - 2].kind.isList
    let lastKind = continues ? new.lines[new.lines.count - 2].kind : .paragraph
    if !CfRichTextLines(attributed, lastKind: lastKind).repairs.isEmpty {
      edit { text, selection in text.transform(updating: &selection) { $0.cfRepair(lastKind: lastKind) } }
    }
    return false
  }

  /// Changes the kind of one line, also of an empty one.
  private func setKind(
    _ kind: CfRichTextBlock.Kind, at offset: Int, text: inout AttributedString,
    selection: inout AttributedTextSelection
  ) {
    let lines = CfRichTextLines(text)
    let index = lines.index(at: offset)
    let line = lines.lines[index]
    text.cfSetKind(kind, in: line.start..<line.end)
    text.cfRepair(lastKind: index == lines.lines.count - 1 ? kind : .paragraph)
    var typing = AttributeContainer()
    typing.cfKind = kind
    let start = CfRichTextLines(text).lines[index].contentStart
    selection = AttributedTextSelection(insertionPoint: text.cfIndex(start), typingAttributes: typing)
  }

  /// `# `, `- `, and `1. ` at the start of a line.
  private static func shortcut(_ prefix: String) -> CfRichTextBlock.Kind? {
    switch prefix {
    case "-", "*": .bulletItem
    case "1.": .orderedItem
    case _ where (1...6).contains(prefix.count) && prefix.allSatisfy { $0 == "#" }: .heading(prefix.count)
    default: nil
    }
  }

  /// Moves the cursor out of the bullet or the number of an item.
  func correctSelection(from old: AttributedTextSelection) {
    guard change == nil, case .insertionPoint(let index) = selection.indices(in: attributed) else { return }
    let offset = attributed.cfOffset(index)
    let lines = CfRichTextLines(attributed)
    let line = lines.lines[lines.index(at: offset)]
    guard offset < line.contentStart else { return }
    var target = line.contentStart
    // The left arrow key moved the cursor from the start of the text.
    if offset == line.contentStart - 1, line.start > 0,
      case .insertionPoint(let index) = old.indices(in: attributed),
      attributed.cfOffset(index) == line.contentStart
    {
      target = line.start - 1
    }
    selection = AttributedTextSelection(insertionPoint: attributed.cfIndex(target))
  }

  /// Changes the text with the selection. On the Mac, the `TextEditor` registers it for undo.
  private func edit(_ body: (inout AttributedString, inout AttributedTextSelection) -> Void) {
    let old = step
    var text = attributed
    var selection = selection
    body(&text, &selection)
    attributed = text
    self.selection = selection
    if !isCorrecting { addStep(from: old) }
    updateHistory()
  }

  // MARK: Selection

  private var selectedRange: Range<Int> {
    switch selection.indices(in: attributed) {
    case .insertionPoint(let index):
      let offset = attributed.cfOffset(index)
      return offset..<offset
    case .ranges(let ranges):
      guard let first = ranges.ranges.first, let last = ranges.ranges.last else { return 0..<0 }
      return attributed.cfOffset(first.lowerBound)..<attributed.cfOffset(last.upperBound)
    }
  }

  private var typedKind: CfRichTextBlock.Kind { selection.typingAttributes(in: attributed).cfKind }

  /// The attributes of the selected characters, or of the next character.
  private var selectedAttributes: [AttributeContainer] {
    let range = selectedRange
    if range.isEmpty { return [selection.typingAttributes(in: attributed)] }
    return attributed[attributed.cfRange(range)].runs.map(\.attributes).filter { !$0.cfIsMarker }
  }

  /// The selection, or the whole link at the cursor.
  private var linkRange: Range<Int> {
    let range = selectedRange
    guard range.isEmpty else { return range }
    var start = 0
    for (url, part) in attributed.runs[\.link] {
      let end = start + attributed.characters[part].count
      if url != nil, start <= range.lowerBound, range.lowerBound <= end { return start..<end }
      start = end
    }
    return range
  }
}
