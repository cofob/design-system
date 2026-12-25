import SwiftUI

/// A text field with a label, a hint, and an error.
///
/// The editor is the stock `TextField`, so its modifiers work from outside: `textContentType`, `keyboardType`,
/// `submitLabel`, `onSubmit`, and `focused`.
public struct CfTextField<Leading: View, Trailing: View>: View {
  let label: LocalizedStringResource
  @Binding var text: String
  let prompt: LocalizedStringResource?
  let size: CfControlSize
  let hint: LocalizedStringResource?
  let error: LocalizedStringResource?
  let required: Bool
  let maxLength: Int?
  let showCount: Bool
  let countLabel: LocalizedStringResource?
  let leading: Leading
  let trailing: Trailing

  /// - Parameters:
  ///   - error: Takes the place of the hint and marks the field as invalid.
  ///   - maxLength: Longer text is cut.
  ///   - showCount: Shows the number of characters next to `maxLength`.
  ///   - countLabel: Text for VoiceOver before the number of characters that are left.
  ///   - leading: Content before the text, inside the field.
  ///   - trailing: Content after the text, inside the field.
  public init(
    _ label: LocalizedStringResource,
    text: Binding<String>,
    prompt: LocalizedStringResource? = nil,
    size: CfControlSize = .md,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false,
    maxLength: Int? = nil,
    showCount: Bool = false,
    countLabel: LocalizedStringResource? = nil,
    @ViewBuilder leading: () -> Leading = { EmptyView() },
    @ViewBuilder trailing: () -> Trailing = { EmptyView() }
  ) {
    self.label = label
    _text = text
    self.prompt = prompt
    self.size = size
    self.hint = hint
    self.error = error
    self.required = required
    self.maxLength = maxLength
    self.showCount = showCount
    self.countLabel = countLabel
    self.leading = leading()
    self.trailing = trailing()
  }

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @FocusState private var isFocused: Bool

  public var body: some View {
    VStack(alignment: .leading, spacing: metrics.space1_5) {
      Text(required ? "\(Text(label)) *" : "\(Text(label))")
        .cfFont(\.fontMd, weight: .semibold)
        .foregroundStyle(.cf(\.textStrong))
        .accessibilityHidden(true)
        .onTapGesture { isFocused = true }
      switch theme.style {
      case .cofob: cofobField
      case .system: systemField
      }
      if message != nil || showsCount {
        HStack(alignment: .firstTextBaseline, spacing: metrics.space2) {
          if let message { CfFieldMessage(message, isError: error != nil).accessibilityHidden(true) }
          if showsCount {
            Spacer(minLength: 0)
            counter
          }
        }
      }
    }
    .onChange(of: text, initial: true) {
      if let maxLength, text.count > maxLength { text = String(text.prefix(maxLength)) }
    }
    .onChange(of: error) {
      if let error { AccessibilityNotification.Announcement(String(localized: error)).post() }
    }
  }

  private var message: LocalizedStringResource? { error ?? hint }
  private var showsCount: Bool { showCount && maxLength != nil }

  /// The stock field. All drawing is around it.
  private var editor: some View {
    // Without a prompt the stock field shows the label in its place.
    TextField(
      text: $text,
      prompt: Text(verbatim: prompt.map { String(localized: $0) } ?? "").foregroundStyle(.cf(\.textSubtle))
    ) {
      Text(label)
    }
    .labelsHidden()
    .focused($isFocused)
    .accessibilityLabel(required ? Text("\(Text(label)), required", bundle: .module) : Text(label))
    .accessibilityHint(message.map { Text($0) } ?? Text(verbatim: ""))
    .cfFieldTarget()
  }

  private var cofobField: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusMd)
    return HStack(spacing: metrics.space2) {
      leading
      editor.textFieldStyle(.plain).focusEffectDisabled()
      trailing
    }
    .cfFont(size.font)
    .foregroundStyle(.cf(\.text))
    .padding(.horizontal, metrics.space3)
    .padding(.vertical, size.paddingBlock(metrics))
    .frame(minHeight: size.height(metrics))
    .background(.cf(isEnabled ? \.surfaceRaised : \.surfaceMuted), in: shape)
    .overlay { shape.strokeBorder(.cf(error == nil ? \.borderStrong : \.danger)) }
    .cfFocusRing(isFocused, cornerRadius: metrics.radiusMd)
    .compositingGroup()
    .opacity(isEnabled ? 1 : 0.7)
    .cfTarget()
    .contentShape(.rect)
    .onTapGesture { isFocused = true }
  }

  private var systemField: some View {
    HStack(spacing: metrics.space2) {
      leading
      editor.textFieldStyle(.bordered)
      trailing
    }
    .cfFont(size.font)
    .controlSize(CfPlatform.controlSize(size, density: theme.density))
    .cfTarget()
  }

  @ViewBuilder private var counter: some View {
    if let maxLength {
      Text(verbatim: "\(text.count)/\(maxLength)")
        .monospacedDigit()
        .cfFont(\.fontSm)
        .foregroundStyle(.cf(\.textMuted))
        .accessibilityLabel(charactersLeft(maxLength))
        .task(id: text) {
          // Speaks after a pause in typing, and only when 10% of the characters or less are left.
          guard isFocused, maxLength - text.count <= maxLength / 10 else { return }
          guard (try? await Task.sleep(for: .seconds(1))) != nil else { return }
          AccessibilityNotification.Announcement(charactersLeft(maxLength)).post()
        }
    }
  }

  private func charactersLeft(_ maxLength: Int) -> String {
    let label =
      countLabel.map { String(localized: $0) } ?? String(localized: "Characters left", bundle: .module)
    return "\(label): \(maxLength - text.count)"
  }
}
