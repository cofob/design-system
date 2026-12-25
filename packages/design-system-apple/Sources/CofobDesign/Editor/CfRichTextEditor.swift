import SwiftUI

/// A field for text with headings, lists, links, bold, italic, and code. For text without formats use `CfTextarea`.
///
/// ```swift
/// @State private var note = CfRichTextState()
///
/// CfRichTextEditor("Note", state: note, prompt: "Write a note")
/// ```
///
/// Keys: ⌘B, ⌘I, ⌘E for code, ⌘K for a link, ⇧⌘7 and ⇧⌘8 for lists. `# `, `- `, and `1. ` at the start of a line make
/// a heading and lists. Backspace at the start of a list item makes it a paragraph again.
public struct CfRichTextEditor: View {
  let label: LocalizedStringResource
  let state: CfRichTextState
  let prompt: LocalizedStringResource?
  let toolbar: [CfRichTextTool]
  let size: CfControlSize
  let readOnly: Bool
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let required: Bool
  let maxLength: Int?
  let minHeight: Double?
  let maxHeight: Double?
  let labels: CfRichTextLabels

  /// - Parameters:
  ///   - toolbar: Without a tool there is no toolbar. The keys work.
  ///   - error: Takes the place of the hint and marks the field as invalid.
  ///   - maxLength: The editor takes no more characters than this.
  ///   - minHeight: The height of the text without the toolbar. Without it, the size sets the height.
  ///   - maxHeight: The field grows with the text up to this height. Longer text scrolls.
  public init(
    _ label: LocalizedStringResource, state: CfRichTextState, prompt: LocalizedStringResource? = nil,
    toolbar: [CfRichTextTool] = CfRichTextTool.all, size: CfControlSize = .md, readOnly: Bool = false,
    hint: LocalizedStringResource? = nil, error: LocalizedStringResource? = nil, required: Bool = false,
    maxLength: Int? = nil, minHeight: Double? = nil, maxHeight: Double? = nil,
    labels: CfRichTextLabels = CfRichTextLabels()
  ) {
    self.label = label
    self.state = state
    self.prompt = prompt
    self.toolbar = toolbar
    self.size = size
    self.readOnly = readOnly
    self.hint = hint
    _error = CfFieldError(error)
    self.required = required
    self.maxLength = maxLength
    self.minHeight = minHeight
    self.maxHeight = maxHeight
    self.labels = labels
  }

  @Environment(\.self) private var environment
  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.undoManager) private var undoManager
  @FocusState private var isFocused: Bool
  @State private var editsLink = false

  public var body: some View {
    CfFieldScaffold(hint: hint, error: error, showsFooter: maxLength != nil) {
      let shape = RoundedRectangle(cornerRadius: metrics.radiusMd)
      let content = VStack(alignment: .leading, spacing: 0) {
        if !toolbar.isEmpty, !readOnly {
          CfRichTextToolbar(state: state, tools: toolbar, labels: labels) { editsLink = true }
            .padding(metrics.space1)
          CfHairline()
        }
        text(CfRichTextLook(size: size, in: environment))
      }
      switch theme.style {
      case .cofob:
        content
          .background(.cf(isEnabled ? \.surfaceRaised : \.surfaceMuted), in: shape)
          .overlay { shape.strokeBorder(.cf($error ? \.danger : \.borderStrong)).allowsHitTesting(false) }
          .cfFocusRing(isFocused, cornerRadius: metrics.radiusMd)
          .compositingGroup()
          .opacity(isEnabled ? 1 : 0.7)
      case .system:
        content.background(.fill.quaternary, in: shape)
      }
    } label: {
      CfFieldLabel(text: label, required: required).onTapGesture { isFocused = true }
    } footer: {
      Spacer(minLength: 0)
      if let maxLength {
        CfCharacterCounter(text: state.text, maxLength: maxLength, label: nil, isFocused: isFocused)
      }
    }
    .sheet(isPresented: $editsLink) { CfRichTextLinkDialog(state: state, labels: labels) }
    .background { if isFocused, !readOnly { shortcuts } }
    .onChange(of: undoManager, initial: true) {
      if CfPlatform.hasTextHistory { state.undoManager = undoManager }
    }
    .onReceive(NotificationCenter.default.publisher(for: .NSUndoManagerDidUndoChange)) { _ in
      state.updateHistory()
    }
    .onReceive(NotificationCenter.default.publisher(for: .NSUndoManagerDidRedoChange)) { _ in
      state.updateHistory()
    }
    .onChange(of: state.changes) { state.finishChange(maxLength: maxLength) }
    .task(id: TextHistory(text: state.attributed, isFocused: isFocused)) {
      // After the update of the text view, which removes the steps.
      if isFocused { state.connectHistory(to: CfPlatform.focusedUndoManager) }
    }
    .onChange(of: state.selection) { old, _ in state.correctSelection(from: old) }
  }

  private struct TextHistory: Equatable {
    let text: AttributedString
    let isFocused: Bool
  }

  private func text(_ look: CfRichTextLook) -> some View {
    // The hidden text gives the height, because a TextEditor takes all the space that it gets.
    Text(look.styled(state.attributed.cfWithoutEmptyEnd))
      .frame(maxWidth: .infinity, alignment: .topLeading)
      .textSelection(.enabled)
      .allowsHitTesting(readOnly)
      .opacity(readOnly ? 1 : 0)
      .accessibilityHidden(!readOnly)
      .accessibilityLabel(
        Text(verbatim: readOnly ? "\(String(localized: label)), \(state.text)" : "")
      )
      .padding(.horizontal, metrics.space3)
      .padding(.vertical, size == .sm ? metrics.space2 : metrics.space3)
      .frame(minHeight: height, maxHeight: maxHeight.map { max($0, height) }, alignment: .topLeading)
      .fixedSize(horizontal: false, vertical: true)
      .overlay(alignment: .topLeading) {
        if !readOnly {
          editor(look)
            .padding(.horizontal, metrics.space3)
            .padding(.vertical, size == .sm ? metrics.space2 : metrics.space3)
        }
      }
      .clipped()
      .lineHeight(.multiple(factor: 1.5))
  }

  private func editor(_ look: CfRichTextLook) -> some View {
    TextEditor(
      text: Binding(get: { state.attributed }, set: { state.write($0) }),
      selection: Binding(get: { state.selection }, set: { state.selection = $0 })
    )
    .attributedTextFormattingDefinition(CfRichTextFormatting(look: look))
    .font(look.font(.paragraph, []))
    .scrollContentBackground(.hidden)
    .focused($isFocused)
    .focusEffectDisabled()
    .cfFieldAccessibility(label, required: required, message: error ?? hint)
    .padding(CfPlatform.textEditorInsets)
    .overlay(alignment: .topLeading) {
      if state.attributed.characters.isEmpty, state.kind == .paragraph, let prompt {
        Text(prompt)
          .font(look.font(.paragraph, []))
          .foregroundStyle(.cf(\.textSubtle))
          .allowsHitTesting(false)
          .accessibilityHidden(true)
      }
    }
  }

  private var height: Double {
    if let minHeight { return minHeight }
    let scale = metrics.controlHeightMd / CfMetrics.comfortable.controlHeightMd
    return switch size {
    case .sm: 96 * scale
    case .md: 160 * scale
    case .lg: 224 * scale
    }
  }

  private var shortcuts: some View {
    Group {
      Button("") { state.toggle(.bold) }.keyboardShortcut("b")
      Button("") { state.toggle(.italic) }.keyboardShortcut("i")
      Button("") { state.toggle(.code) }.keyboardShortcut("e")
      Button("") { editsLink = true }.keyboardShortcut("k")
      Button("") { state.toggleKind(.orderedItem) }.keyboardShortcut("7", modifiers: [.command, .shift])
      Button("") { state.toggleKind(.bulletItem) }.keyboardShortcut("8", modifiers: [.command, .shift])
    }
    .buttonStyle(.plain)
    .focusable(false)
    .frame(width: 1, height: 1)
    .accessibilityHidden(true)
  }
}

extension AttributedString {
  /// A `Text` has no space for an empty last line.
  fileprivate var cfWithoutEmptyEnd: AttributedString {
    guard characters.isEmpty || characters.last == "\n" else { return self }
    return self + AttributedString(" ")
  }
}

private struct CfRichTextLinkDialog: View {
  let state: CfRichTextState
  let labels: CfRichTextLabels

  @Environment(\.dismiss) private var dismiss
  @Environment(\.openURL) private var openURL
  @State private var address = ""
  @State private var isInvalid = false
  @FocusState private var isFocused: Bool

  var body: some View {
    CfDialog(labels.linkTitle, size: .sm) {
      CfTextField(labels.url, text: $address, error: isInvalid ? labels.invalidUrl : nil)
        .focused($isFocused)
        .autocorrectionDisabled()
        .onSubmit(apply)
        .onChange(of: address) { isInvalid = false }
    } footer: {
      if let link = state.link {
        Button {
          openURL(link)
        } label: {
          labels.open
        }.buttonStyle(.cf(.secondary))
        Button {
          state.setLink(nil)
          dismiss()
        } label: {
          labels.remove
        }
        .buttonStyle(.cf(.secondary))
      }
      Button(action: apply) { labels.apply }.buttonStyle(.cf()).keyboardShortcut(.defaultAction)
    }
    .onAppear {
      address = state.link?.absoluteString ?? ""
      isFocused = true
    }
  }

  private func apply() {
    guard let url = Self.url(address.trimmingCharacters(in: .whitespaces)), state.setLink(url) else {
      isInvalid = true
      return
    }
    dismiss()
  }

  /// Adds `https://` to an address without a scheme, such as `example.com`.
  static func url(_ address: String) -> URL? {
    if address.isEmpty { return nil }
    if address.contains(":") { return URL(string: address) }
    return URL(string: address.contains("@") ? "mailto:\(address)" : "https://\(address)")
  }
}
