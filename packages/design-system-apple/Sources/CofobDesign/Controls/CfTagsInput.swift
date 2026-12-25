import SwiftUI

/// A field for several values of free text. Return or a comma adds the text. For known values use `CfCombobox`.
///
/// The editor is the stock `TextField`, so its modifiers work from outside, such as `keyboardType` and
/// `textInputAutocapitalization`.
public struct CfTagsInput: View {
  let label: LocalizedStringResource
  @Binding var values: [String]
  let prompt: LocalizedStringResource?
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let required: Bool
  let rules: CfTagRules

  /// - Parameters:
  ///   - max: The largest number of values.
  ///   - validate: Returns an error text for a value that is not valid. The value then stays in the field.
  public init(
    _ label: LocalizedStringResource,
    values: Binding<[String]>,
    prompt: LocalizedStringResource? = nil,
    max: Int? = nil,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false,
    validate: @escaping (String) -> LocalizedStringResource? = { _ in nil },
    labels: CfTagsLabels = CfTagsLabels()
  ) {
    self.label = label
    _values = values
    self.prompt = prompt
    self.hint = hint
    _error = CfFieldError(error)
    self.required = required
    rules = CfTagRules(max: max, validate: validate, labels: labels)
  }

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @State private var text = ""
  @State private var isPasted = false
  @State private var problem: LocalizedStringResource?
  @FocusState private var isFocused: Bool

  public var body: some View {
    CfFieldScaffold(hint: hint, error: shownError) {
      switch theme.style {
      case .cofob:
        content
          .padding(.leading, values.isEmpty ? 0 : metrics.space1 - metrics.space3)
          .cfFieldFace(size: .md, isInvalid: problem != nil || $error, isFocused: isFocused) {
            isFocused = true
          }
      case .system:
        content
          .cfFont(\.fontMd)
          .padding(.horizontal, metrics.space2)
          .background(.fill.quaternary, in: .rect(cornerRadius: metrics.radiusMd))
          .contentShape(.rect)
          .onTapGesture { isFocused = true }
      }
    } label: {
      CfFieldLabel(text: label, required: required).onTapGesture { isFocused = true }
    }
    .onChange(of: text) { old, new in
      edit(from: old, to: new)
      isPasted = false
    }
    .onChange(of: isFocused) {
      if !isFocused { commit() }
    }
  }

  private var shownError: LocalizedStringResource? { problem ?? error }

  private var content: some View {
    CfChipLayout(gap: metrics.space1) {
      ForEach(values, id: \.self) { value in
        CfChip(label: value, removeLabel: rules.labels.remove(value)) { remove(value) }
      }
      editor
    }
  }

  private var editor: some View {
    TextField(
      text: input,
      prompt: Text(verbatim: prompt.map { String(localized: $0) } ?? "").foregroundStyle(.cf(\.textSubtle))
    ) {
      Text(label)
    }
    .labelsHidden()
    .textFieldStyle(.plain)
    .focused($isFocused)
    .focusEffectDisabled()
    .submitLabel(.return)
    .onSubmit {
      guard !text.isEmpty else { return }
      commit()
      // The next value.
      isFocused = true
    }
    // The text field of iOS does not report this key.
    .onKeyPress(.delete, phases: .down) { _ in
      guard text.isEmpty, let last = values.last else { return .ignored }
      remove(last)
      return .handled
    }
    .cfFieldAccessibility(label, required: required, message: shownError ?? hint)
    .cfFieldTarget()
    .frame(minHeight: metrics.targetSize)
  }

  /// A busy app gets several typed characters in one `onChange`, but each of them comes through this binding.
  private var input: Binding<String> {
    Binding {
      text
    } set: { new in
      if CfTagRules.isPaste(from: text, to: new) { isPasted = true }
      text = new
    }
  }

  private func edit(from old: String, to new: String) {
    guard new != old else { return }
    // A change that the field makes itself keeps the error.
    if let result = rules.entry(new, isPasted: isPasted, to: values),
      result.rest != new
    {
      accept(result)
    } else if isFocused && !new.isEmpty && new != rejected {
      problem = nil
    }
  }

  /// The text that the rules did not accept.
  @State private var rejected = ""

  private func commit() {
    if !text.isEmpty { accept(rules.add(text, to: values)) }
  }

  private func accept(_ result: CfTagRules.Result) {
    rejected = result.rest
    text = result.rest
    problem = result.error
    if values != result.values { values = result.values }
    var messages: [LocalizedStringResource] = []
    if !result.added.isEmpty { messages.append(rules.labels.added(result.added.joined(separator: ", "))) }
    if !result.duplicates.isEmpty {
      messages.append(rules.labels.duplicate(result.duplicates.joined(separator: ", ")))
    }
    announce(messages)
  }

  private func remove(_ value: String) {
    problem = nil
    values.removeAll { $0 == value }
    announce([rules.labels.removed(value)])
  }

  private func announce(_ messages: [LocalizedStringResource]) {
    guard !messages.isEmpty else { return }
    let text = messages.map { String(localized: $0) }.joined(separator: ". ")
    AccessibilityNotification.Announcement(text).post()
  }
}
