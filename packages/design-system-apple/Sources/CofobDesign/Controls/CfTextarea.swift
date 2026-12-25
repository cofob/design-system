import SwiftUI

/// A field for text with several lines.
///
/// The editor is the stock `TextEditor`, so its modifiers work from outside, such as `focused` and
/// `autocorrectionDisabled`.
public struct CfTextarea: View {
  let label: LocalizedStringResource
  @Binding var text: String
  let prompt: LocalizedStringResource?
  let size: CfControlSize
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let required: Bool
  let rows: ClosedRange<Int>
  let maxLength: Int?
  let showCount: Bool
  let countLabel: LocalizedStringResource?

  /// - Parameters:
  ///   - rows: The height in lines. Longer text scrolls.
  ///   - maxRows: The field grows with the text up to this height.
  ///   - maxLength: Longer text is cut.
  ///   - showCount: Shows the number of characters next to `maxLength`.
  ///   - countLabel: Text for VoiceOver before the number of characters that are left.
  public init(
    _ label: LocalizedStringResource,
    text: Binding<String>,
    prompt: LocalizedStringResource? = nil,
    size: CfControlSize = .md,
    rows: Int = 4,
    maxRows: Int? = nil,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false,
    maxLength: Int? = nil,
    showCount: Bool = false,
    countLabel: LocalizedStringResource? = nil
  ) {
    self.label = label
    _text = text
    self.prompt = prompt
    self.size = size
    self.rows = rows...max(rows, maxRows ?? rows)
    self.hint = hint
    _error = CfFieldError(error)
    self.required = required
    self.maxLength = maxLength
    self.showCount = showCount
    self.countLabel = countLabel
  }

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @FocusState private var isFocused: Bool

  public var body: some View {
    CfFieldScaffold(hint: hint, error: error, showsFooter: showCount && maxLength != nil) {
      switch theme.style {
      case .cofob:
        editor
          .padding(.vertical, metrics.space2)
          .cfFieldFace(size: size, isInvalid: $error, isFocused: isFocused) { isFocused = true }
      case .system:
        editor
          .cfFont(size.font)
          .padding(.horizontal, metrics.space3)
          .padding(.vertical, metrics.space2)
          .background(.fill.quaternary, in: .rect(cornerRadius: metrics.radiusMd))
      }
    } label: {
      CfFieldLabel(text: label, required: required).onTapGesture { isFocused = true }
    } footer: {
      Spacer(minLength: 0)
      if let maxLength {
        CfCharacterCounter(text: text, maxLength: maxLength, label: countLabel, isFocused: isFocused)
      }
    }
    .onChange(of: text, initial: true) {
      if let maxLength, text.count > maxLength { text = String(text.prefix(maxLength)) }
    }
  }

  private var editor: some View {
    // The hidden text gives the height, because a TextEditor takes all the space that it gets.
    Text(verbatim: text.hasSuffix("\n") || text.isEmpty ? text + " " : text)
      .lineLimit(rows)
      .frame(maxWidth: .infinity, alignment: .topLeading)
      .hidden()
      .accessibilityHidden(true)
      .overlay(alignment: .topLeading) {
        TextEditor(text: $text)
          .scrollContentBackground(.hidden)
          .focused($isFocused)
          .focusEffectDisabled()
          .cfFieldAccessibility(label, required: required, message: error ?? hint)
          .padding(CfPlatform.textEditorInsets)
      }
      .overlay(alignment: .topLeading) {
        if text.isEmpty, let prompt {
          Text(prompt)
            .foregroundStyle(.cf(\.textSubtle))
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
      }
  }
}

/// The number of characters of a field with a limit.
struct CfCharacterCounter: View {
  let text: String
  let maxLength: Int
  let label: LocalizedStringResource?
  let isFocused: Bool

  var body: some View {
    Text(verbatim: "\(text.count)/\(maxLength)")
      .monospacedDigit()
      .cfFont(\.fontSm)
      .foregroundStyle(.cf(\.textMuted))
      .accessibilityLabel(charactersLeft)
      .task(id: text) {
        // Speaks after a pause in typing, and only when 10% of the characters or less are left.
        guard isFocused, maxLength - text.count <= maxLength / 10 else { return }
        guard (try? await Task.sleep(for: .seconds(1))) != nil else { return }
        AccessibilityNotification.Announcement(charactersLeft).post()
      }
  }

  private var charactersLeft: String {
    let label = label.map { String(localized: $0) } ?? String(localized: "Characters left", bundle: .module)
    return "\(label): \(maxLength - text.count)"
  }
}
