import SwiftUI

/// What the OS offers to fill into a `CfPasswordInput`.
public enum CfPasswordAutofill: Sendable, CaseIterable {
  /// A saved password.
  case current
  /// A new strong password, which the OS then saves.
  case new
  case off
}

/// A password field with a button that shows the text.
public struct CfPasswordInput: View {
  let label: LocalizedStringResource
  @Binding var text: String
  let prompt: LocalizedStringResource?
  let size: CfControlSize
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let required: Bool
  let autofill: CfPasswordAutofill
  let toggleLabel: LocalizedStringResource?

  /// - Parameter toggleLabel: The name of the button that shows the text. "Show password" by default.
  public init(
    _ label: LocalizedStringResource,
    text: Binding<String>,
    prompt: LocalizedStringResource? = nil,
    size: CfControlSize = .md,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false,
    autofill: CfPasswordAutofill = .current,
    toggleLabel: LocalizedStringResource? = nil
  ) {
    self.label = label
    _text = text
    self.prompt = prompt
    self.size = size
    self.hint = hint
    _error = CfFieldError(error)
    self.required = required
    self.autofill = autofill
    self.toggleLabel = toggleLabel
  }

  private enum Editor { case hidden, shown }

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @State private var isShown = false
  @FocusState private var focus: Editor?

  public var body: some View {
    CfFieldScaffold(hint: hint, error: error) {
      switch theme.style {
      case .cofob:
        HStack(spacing: metrics.space2) {
          editor.textFieldStyle(.plain).focusEffectDisabled()
          toggle
        }
        .cfFieldFace(size: size, isInvalid: $error, isFocused: focus != nil) { setFocus() }
      case .system:
        HStack(spacing: metrics.space2) {
          editor.textFieldStyle(.bordered)
          toggle
        }
        .cfFont(size.font)
        .controlSize(CfPlatform.controlSize(size, density: theme.density))
        .cfTarget()
        .cfTargetTap { setFocus() }
      }
    } label: {
      CfFieldLabel(text: label, required: required).onTapGesture { setFocus() }
    }
  }

  @ViewBuilder private var editor: some View {
    let prompt = Text(verbatim: prompt.map { String(localized: $0) } ?? "").foregroundStyle(.cf(\.textSubtle))
    Group {
      if isShown {
        TextField(text: $text, prompt: prompt) { Text(label) }.focused($focus, equals: .shown)
      } else {
        SecureField(text: $text, prompt: prompt) { Text(label) }.focused($focus, equals: .hidden)
      }
    }
    .labelsHidden()
    .autocorrectionDisabled()
    .cfPasswordAutofill(autofill)
    .cfFieldAccessibility(label, required: required, message: error ?? hint)
    .cfFieldTarget()
  }

  private var toggle: some View {
    CfFieldAction(
      label: toggleLabel.map { Text($0) } ?? Text("Show password", bundle: .module),
      systemImage: isShown ? "eye.slash" : "eye"
    ) {
      let hadFocus = focus != nil
      isShown.toggle()
      // The stock fields are two views, so the focus moves to the new one.
      if hadFocus { setFocus() }
    }
    .accessibilityAddTraits(.isToggle)
    .accessibilityValue(Text(verbatim: isShown ? "1" : "0"))
  }

  private func setFocus() { focus = isShown ? .shown : .hidden }
}

extension View {
  fileprivate func cfPasswordAutofill(_ autofill: CfPasswordAutofill) -> some View {
    let content =
      switch autofill {
      case .current: textContentType(.password)
      case .new: textContentType(.newPassword)
      case .off: textContentType(nil)
      }
    #if os(iOS)
      return content.textInputAutocapitalization(.never)
    #else
      return content
    #endif
  }
}
