import SwiftUI

/// A text field for a search in the page. For the search of a whole window use the stock `searchable`.
public struct CfSearchField: View {
  let label: LocalizedStringResource
  @Binding var text: String
  let prompt: LocalizedStringResource?
  let size: CfControlSize
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let clearLabel: LocalizedStringResource?
  let onSearch: (String) -> Void

  /// - Parameters:
  ///   - clearLabel: The name of the button that clears the field. "Clear search" by default.
  ///   - onSearch: Runs after Return, and with an empty text after the field is cleared.
  public init(
    _ label: LocalizedStringResource,
    text: Binding<String>,
    prompt: LocalizedStringResource? = nil,
    size: CfControlSize = .md,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    clearLabel: LocalizedStringResource? = nil,
    onSearch: @escaping (String) -> Void = { _ in }
  ) {
    self.label = label
    _text = text
    self.prompt = prompt
    self.size = size
    self.hint = hint
    _error = CfFieldError(error)
    self.clearLabel = clearLabel
    self.onSearch = onSearch
  }

  @FocusState private var isFocused: Bool

  public var body: some View {
    CfTextField(label, text: $text, prompt: prompt, size: size, hint: hint, error: error) {
      Image(systemName: "magnifyingglass").foregroundStyle(.cf(\.textMuted)).accessibilityHidden(true)
    } trailing: {
      if !text.isEmpty {
        CfFieldAction(
          label: clearLabel.map { Text($0) } ?? Text("Clear search", bundle: .module), systemImage: "xmark"
        ) {
          clear()
          isFocused = true
        }
      }
    }
    .focused($isFocused)
    .autocorrectionDisabled()
    .submitLabel(.search)
    .onSubmit { onSearch(text) }
    .onKeyPress(.escape) {
      // An empty field leaves Escape to the dialog around it.
      guard !text.isEmpty else { return .ignored }
      clear()
      return .handled
    }
  }

  private func clear() {
    text = ""
    onSearch("")
  }
}
