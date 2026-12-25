import SwiftUI

/// A field for a message with a button that sends it:
///
/// ```swift
/// CfMessageComposer(text: $draft) { text in await send(text) } actions: {
///   Button("Attach a file", systemImage: "paperclip") { isImporterOpen = true }
/// }
/// ```
///
/// On a hardware keyboard, Return sends the message, and Shift and Return start a new line. The keyboard on the screen
/// starts a new line with Return.
public struct CfMessageComposer<Header: View, Actions: View>: View {
  let label: LocalizedStringResource
  @Binding var text: String
  let prompt: LocalizedStringResource?
  let sendLabel: LocalizedStringResource
  let error: LocalizedStringResource?
  let isPending: Bool
  let allowsEmpty: Bool
  let hasFormatting: Bool
  let suggestions: [CfMessageSuggestions]
  private var files: (([URL]) -> Void)?
  let onSend: (String) async -> Bool
  let header: Header
  let actions: Actions

  @State private var isSending = false
  @State private var isDropTarget = false
  @State private var selection: TextSelection?
  @State private var found: [CfMessageSuggestion] = []
  @State private var query: CfSuggestionQuery?
  @State private var active = 0
  @FocusState private var isFocused: Bool
  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.dynamicTypeSize) private var typeSize

  /// - Parameters:
  ///   - label: The name of the field, "Message" by default.
  ///   - prompt: The text in the empty field. By default it is the label.
  ///   - sendLabel: The name of the button for assistive apps, "Send" by default.
  ///   - isPending: Shows a spinner in the button and blocks the field.
  ///   - allowsEmpty: A person can send a message without a text, for example with files.
  ///   - formatting: Command with B or I, and Shift and Command with X or M, add Markdown marks to the text.
  ///   - onSend: `true` clears the field, `false` keeps the text. The button shows a spinner while it runs.
  ///   - header: The parts above the text, such as a `CfMessageQuote` or a `CfAttachmentList`.
  ///   - actions: Icon buttons next to the one that sends the message.
  public init(
    _ label: LocalizedStringResource? = nil, text: Binding<String>, prompt: LocalizedStringResource? = nil,
    sendLabel: LocalizedStringResource? = nil, error: LocalizedStringResource? = nil, isPending: Bool = false,
    allowsEmpty: Bool = false, formatting: Bool = false, suggestions: [CfMessageSuggestions] = [],
    onSend: @escaping (String) async -> Bool,
    @ViewBuilder header: () -> Header = { EmptyView() },
    @ViewBuilder actions: () -> Actions = { EmptyView() }
  ) {
    self.label = label ?? LocalizedStringResource("Message", bundle: .cfModule)
    _text = text
    self.prompt = prompt
    self.sendLabel = sendLabel ?? LocalizedStringResource("Send", bundle: .cfModule)
    self.error = error
    self.isPending = isPending
    self.allowsEmpty = allowsEmpty
    hasFormatting = formatting
    self.suggestions = suggestions
    self.onSend = onSend
    self.header = header()
    self.actions = actions()
  }

  /// Receives copies of files that a person pastes or drops.
  public func onFiles(_ action: @escaping ([URL]) -> Void) -> CfMessageComposer {
    var composer = self
    composer.files = action
    return composer
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: metrics.space1_5) {
      VStack(alignment: .leading, spacing: metrics.space1) {
        header
        HStack(alignment: .bottom, spacing: metrics.space1) {
          field
          actions.buttonStyle(.cfIcon(.ghost))
          Button(action: send) {
            Label {
              Text(sendLabel)
            } icon: {
              Image(systemName: "arrow.up")
            }
          }
          .buttonStyle(.cfIcon(.primary, loading: isBusy))
          .disabled(!canSend && !isBusy)
        }
      }
      .padding(metrics.space1)
      .modifier(ComposerFace(isInvalid: error != nil, isFocused: isFocused, isDropTarget: isDropTarget))
      .modifier(ComposerFiles(isTargeted: $isDropTarget, onFiles: isEnabled && !isBusy ? files : nil))
      .overlay(alignment: .topLeading) { suggestionList }
      if let error { CfFieldMessage(error, isError: true) }
    }
    .frame(maxWidth: 704)
    .cfAnnounces(error)
    .task(id: CfSuggestionQuery(text, cursor: cursor, signs: suggestions.map(\.sign))) { await search() }
  }

  private var isBusy: Bool { isPending || isSending }

  private var canSend: Bool {
    isEnabled && !isBusy && (allowsEmpty || text.contains { !$0.isWhitespace })
  }

  private var field: some View {
    TextField(
      text: $text, selection: $selection, prompt: Text(prompt ?? label).foregroundStyle(.cf(\.textSubtle)),
      axis: .vertical
    ) {
      Text(label)
    }
    .labelsHidden()
    .focused($isFocused)
    .cfFieldAccessibility(label, message: error)
    .textFieldStyle(.plain)
    .lineLimit(1...8)
    .cfFont(\.fontMd)
    .foregroundStyle(.cf(\.text))
    .focusEffectDisabled()
    .disabled(isBusy)
    .onKeyPress(keys: [.return, .tab, .escape, .upArrow, .downArrow], phases: .down, action: press)
    .background { if hasFormatting && isFocused { formatButtons } }
    .padding(.horizontal, metrics.space2)
    .padding(.vertical, metrics.space1_5)
    .frame(
      maxWidth: .infinity, minHeight: max(metrics.controlHeightMd, metrics.targetSize), alignment: .leading
    )
    .contentShape(.rect)
    .onTapGesture { isFocused = true }
    // A new field, because a UITextView keeps its height when the text becomes smaller.
    .id(typeSize)
  }

  // MARK: Send

  private func send() {
    guard canSend else { return }
    isSending = true
    Task {
      let isSent = await onSend(text.trimmingCharacters(in: .whitespacesAndNewlines))
      isSending = false
      if isSent {
        text = ""
        selection = nil
      }
      isFocused = true
    }
  }

  private func press(_ press: KeyPress) -> KeyPress.Result {
    if !found.isEmpty, press.modifiers.isEmpty {
      switch press.key {
      case .downArrow: active = (active + 1) % found.count
      case .upArrow: active = (active + found.count - 1) % found.count
      case .return, .tab: choose(found[active])
      case .escape: found = []
      default: return .ignored
      }
      return .handled
    }
    guard press.key == .return, press.modifiers.isEmpty else { return .ignored }
    send()
    return .handled
  }

  // MARK: Marks

  private var formatButtons: some View {
    ForEach(CfMarkdownMark.allCases, id: \.self) { mark in
      Button {
        toggle(mark)
      } label: {
        Color.clear
      }
      .buttonStyle(.plain)
      .keyboardShortcut(mark.shortcut)
      .focusable(false)
      .accessibilityHidden(true)
    }
  }

  private func toggle(_ mark: CfMarkdownMark) {
    let range =
      switch selection?.indices {
      case .selection(let range) where range.upperBound <= text.endIndex: range
      default: text.endIndex..<text.endIndex
      }
    selection = TextSelection(range: mark.toggle(in: &text, range))
  }

  // MARK: Suggestions

  private var cursor: String.Index {
    guard case .selection(let range) = selection?.indices, range.upperBound <= text.endIndex else {
      return text.endIndex
    }
    return range.upperBound
  }

  private func search() async {
    let query = CfSuggestionQuery(text, cursor: cursor, signs: suggestions.map(\.sign))
    self.query = query
    guard let query, let list = suggestions.first(where: { $0.sign == query.sign }) else {
      found = []
      return
    }
    let items = await list.search(query.word)
    guard !Task.isCancelled else { return }
    active = 0
    found = items
    let count = LocalizedStringResource("\(items.count) suggestions", bundle: .cfModule)
    AccessibilityNotification.Announcement(String(localized: count)).post()
  }

  @ViewBuilder private var suggestionList: some View {
    let gap = metrics.space1
    if isFocused, let query, !found.isEmpty, let list = suggestions.first(where: { $0.sign == query.sign }) {
      SuggestionList(label: list.label, items: found, active: active, choose: choose)
        .alignmentGuide(.top) { $0[.bottom] + gap }
    }
  }

  private func choose(_ item: CfMessageSuggestion) {
    guard let query = CfSuggestionQuery(text, cursor: cursor, signs: suggestions.map(\.sign)) else { return }
    let new = (item.text ?? "\(query.sign)\(item.label)") + " "
    let start = text.distance(from: text.startIndex, to: query.range.lowerBound)
    text.replaceSubrange(query.range, with: new)
    selection = TextSelection(insertionPoint: text.index(text.startIndex, offsetBy: start + new.count))
    found = []
  }
}

private struct ComposerFace: ViewModifier {
  let isInvalid: Bool
  let isFocused: Bool
  let isDropTarget: Bool

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled

  func body(content: Content) -> some View {
    let isCofob = theme.style == .cofob
    let radius = isCofob ? metrics.radiusXl : 24
    let shape = RoundedRectangle(cornerRadius: radius)
    content
      .background {
        if isDropTarget {
          shape.fill(.cf(\.accentSoft))
        } else if isCofob {
          shape.fill(.cf(isEnabled ? \.surfaceRaised : \.surfaceMuted))
        } else {
          shape.fill(.fill.quaternary)
        }
      }
      .overlay {
        shape.strokeBorder(.cf(border(isCofob))).allowsHitTesting(false)
      }
      .cfFocusRing(isFocused && isCofob, cornerRadius: radius)
      .opacity(isEnabled ? 1 : 0.7)
  }

  private func border(_ isCofob: Bool) -> CfColor.Token {
    isInvalid ? \.danger : isDropTarget ? \.accent : isCofob ? \.borderStrong : \.transparent
  }
}

private struct ComposerFiles: ViewModifier {
  @Binding var isTargeted: Bool
  let onFiles: (([URL]) -> Void)?

  func body(content: Content) -> some View {
    if let onFiles {
      content
        .dropDestination(for: CfPickedFile.self) { items, _ in
          onFiles(items.map(\.url))
          return !items.isEmpty
        } isTargeted: {
          isTargeted = $0
        }
        .pasteDestination(for: CfPastedFile.self) { onFiles($0.map(\.url)) }
    } else {
      content
    }
  }
}
