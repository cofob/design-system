import SwiftUI

/// A field for a color with the color picker of the OS and the hexadecimal value.
public struct CfColorField: View {
  let label: LocalizedStringResource
  @Binding var value: String
  let size: CfControlSize
  let labelHidden: Bool
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let required: Bool
  let pickerLabel: LocalizedStringResource?
  let onCommit: ((String) -> Void)?

  /// - Parameters:
  ///   - value: A color such as `#0ea5e9`, or an empty text for no color.
  ///   - labelHidden: The label is only the name for assistive apps.
  ///   - pickerLabel: The name of the button that opens the picker. "Color picker" by default.
  ///   - onCommit: Runs at the end of a change, and not for each step in the picker.
  public init(
    _ label: LocalizedStringResource,
    value: Binding<String>,
    size: CfControlSize = .md,
    labelHidden: Bool = false,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false,
    pickerLabel: LocalizedStringResource? = nil,
    onCommit: ((String) -> Void)? = nil
  ) {
    self.label = label
    _value = value
    self.size = size
    self.labelHidden = labelHidden
    self.hint = hint
    _error = CfFieldError(error)
    self.required = required
    self.pickerLabel = pickerLabel
    self.onCommit = onCommit
  }

  @Environment(\.self) private var environment
  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @ScaledMetric(relativeTo: .body) private var textScale = 1.0
  @State private var text = ""
  @State private var committed: String?
  @State private var isPicking = false
  @FocusState private var isFocused: Bool

  public var body: some View {
    CfFieldScaffold(hint: hint, error: error, labelHidden: labelHidden) {
      switch theme.style {
      case .cofob:
        HStack(spacing: metrics.space2) {
          swatch.padding(.leading, 1 - metrics.space3)
          editor.textFieldStyle(.plain).focusEffectDisabled()
        }
        .cfFieldFace(size: size, isInvalid: $error, isFocused: isFocused) { isFocused = true }
      case .system:
        HStack(spacing: metrics.space2) {
          swatch
          editor.textFieldStyle(.bordered)
        }
        .cfFont(size.font)
        .controlSize(CfPlatform.controlSize(size, density: theme.density))
        .cfTarget()
      }
    } label: {
      CfFieldLabel(text: label, required: required).onTapGesture { isFocused = true }
    }
    .onChange(of: value, initial: true) {
      if CfHexColor(text)?.text != value { text = value }
      if committed == nil { committed = value }
    }
    .onChange(of: text) {
      // A complete value changes the color during typing.
      if isFocused, text.count >= 6, let color = CfHexColor(text) { value = color.text }
    }
    .onChange(of: isFocused) {
      if !isFocused { commitText() }
    }
  }

  private var editor: some View {
    // Without a prompt the stock field shows the label in its place.
    TextField(text: $text, prompt: Text(verbatim: "")) { Text(label) }
      .labelsHidden()
      .focused($isFocused)
      .autocorrectionDisabled()
      .cfColorKeyboard()
      .submitLabel(.done)
      .onSubmit { commitText() }
      .cfFieldAccessibility(label, required: required, message: error ?? hint)
      .cfFieldTarget()
  }

  private var swatch: some View {
    let side = (size.height(metrics) - 2) * min(textScale, 1.75)
    let shape = RoundedRectangle(cornerRadius: metrics.radiusSm)
    return Button {
      isPicking = true
    } label: {
      ZStack {
        if let color = CfHexColor(value) {
          shape.fill(color.color).strokeBorder(.cf(\.border))
        } else {
          shape.fill(.cf(\.surfaceRaised)).strokeBorder(.cf(\.border))
          // No color.
          GeometryReader { area in
            Path {
              $0.move(to: CGPoint(x: 2, y: 2))
              $0.addLine(to: CGPoint(x: area.size.width - 2, y: area.size.height - 2))
            }
            .stroke(.cf(\.danger), lineWidth: 1.5)
          }
        }
      }
      .padding(metrics.space1)
      .frame(width: max(side, metrics.targetSize), height: side)
      .cfTargetOverflow()
    }
    .buttonStyle(.plain)
    .cfColorPicker(isPresented: $isPicking, title: label, color: picked) { commit() }
    .accessibilityLabel(
      Text("\(Text(label)): \(pickerLabel.map { Text($0) } ?? Text("Color picker", bundle: .module))")
    )
    .accessibilityValue(Text(verbatim: value))
  }

  private var picked: Binding<Color> {
    Binding {
      CfHexColor(value)?.color ?? .white
    } set: {
      value = CfHexColor($0, in: environment).text
    }
  }

  /// Text that is not a color goes back to the last value.
  private func commitText() {
    if text.trimmingCharacters(in: .whitespaces).isEmpty {
      value = ""
    } else if let color = CfHexColor(text) {
      value = color.text
    }
    text = value
    commit()
  }

  private func commit() {
    guard value != committed else { return }
    committed = value
    onCommit?(value)
  }
}
