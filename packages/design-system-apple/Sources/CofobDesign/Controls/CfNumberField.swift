import SwiftUI

/// A field for a number with buttons for one step.
///
/// The arrow keys move by one step, with Shift by ten steps, and with Option by a tenth of a step.
public struct CfNumberField<Leading: View>: View {
  let label: LocalizedStringResource
  @Binding var value: Double?
  let min: Double?
  let max: Double?
  let step: Double?
  let maximumFractionDigits: Int?
  let unit: String?
  let size: CfControlSize
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let required: Bool
  let labelHidden: Bool
  let showStepButtons: Bool
  let scrub: Bool
  let calculate: Bool
  let mixed: Bool
  let mixedLabel: LocalizedStringResource?
  let decrementLabel: LocalizedStringResource?
  let incrementLabel: LocalizedStringResource?
  let onCommit: (Double?) -> Void
  let leading: Leading

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.layoutDirection) private var direction
  @Environment(\.locale) private var locale
  @FocusState private var isFocused: Bool
  @State private var text = ""
  /// The person has typed text that is not finished.
  @State private var isTyped = false
  @State private var base: Double?
  @State private var change: Change?
  @State private var drag: Drag?
  @State private var isNarrow = false

  /// The value before a change that `onCommit` does not know yet.
  private struct Change {
    let start: Double?
    let wasMixed: Bool
  }

  private struct Drag {
    let start: Double?
    let wasMixed: Bool
    var value: Double?
    var steps = 0.0
    var isCancelled = false
    let escape: CfEscapeMonitor
  }

  /// - Parameters:
  ///   - step: `nil` steps by 1 and accepts all numbers.
  ///   - scrub: A drag on the label or the leading content changes the number.
  ///   - calculate: Accepts text such as `960/7`. The field calculates it at the end of the edit.
  ///   - mixed: Several things have different values. The field is empty until the person gives one.
  ///   - mixedLabel: The text of an empty field with `mixed`. The default is "Different values".
  ///   - decrementLabel: The name of the minus button. The default is "Decrease" and the label.
  ///   - incrementLabel: The name of the plus button. The default is "Increase" and the label.
  ///   - onCommit: Runs at the end of a change.
  public init(
    _ label: LocalizedStringResource,
    value: Binding<Double?>,
    min: Double? = nil,
    max: Double? = nil,
    step: Double? = 1,
    maximumFractionDigits: Int? = nil,
    unit: String? = nil,
    size: CfControlSize = .md,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false,
    labelHidden: Bool = false,
    showStepButtons: Bool = true,
    scrub: Bool = false,
    calculate: Bool = false,
    mixed: Bool = false,
    mixedLabel: LocalizedStringResource? = nil,
    decrementLabel: LocalizedStringResource? = nil,
    incrementLabel: LocalizedStringResource? = nil,
    @ViewBuilder leading: () -> Leading = { EmptyView() },
    onCommit: @escaping (Double?) -> Void = { _ in }
  ) {
    self.label = label
    _value = value
    self.min = min
    self.max = max
    self.step = step
    self.maximumFractionDigits = maximumFractionDigits
    self.unit = unit
    self.size = size
    self.hint = hint
    _error = CfFieldError(error)
    self.required = required
    self.labelHidden = labelHidden
    self.showStepButtons = showStepButtons
    self.scrub = scrub
    self.calculate = calculate
    self.mixed = mixed
    self.mixedLabel = mixedLabel
    self.decrementLabel = decrementLabel
    self.incrementLabel = incrementLabel
    self.onCommit = onCommit
    self.leading = leading()
    _base = State(initialValue: value.wrappedValue)
  }

  public var body: some View {
    CfFieldScaffold(hint: hint, error: error, labelHidden: labelHidden) {
      switch theme.style {
      case .cofob: cofobField
      case .system: systemField
      }
    } label: {
      handle(CfFieldLabel(text: label, required: required))
    }
    .onChange(of: value, initial: true) { showValue() }
    .onChange(of: mixed) { showValue() }
    .onChange(of: isFocused) { if !isFocused { finish() } }
    .onDisappear { drag?.escape.stop() }
  }

  // MARK: Value

  private var rules: CfNumberRules {
    CfNumberRules(
      min: min, max: max, step: step, base: base, isFree: calculate,
      maximumFractionDigits: maximumFractionDigits)
  }

  private func showValue() {
    guard !isTyped else { return }
    text = mixed ? "" : format(value)
  }

  private func format(_ value: Double?) -> String {
    value.map {
      $0.formatted(.number.grouping(.never).precision(.fractionLength(0...15)).locale(locale))
    } ?? ""
  }

  private func parse() -> Double? { calculate ? CfNumberRules.calculate(text) : CfNumberRules.number(text) }

  private func type(_ newText: String) {
    guard newText != text else { return }
    text = newText
    isTyped = true
    guard !calculate else { return }
    let number = parse()
    if text.isEmpty || number.map({ rules.settle($0) == $0 }) == true { report(number) }
  }

  private func report(_ number: Double?) {
    guard number != value || mixed && number != nil else { return }
    if change == nil { change = Change(start: value, wasMixed: mixed) }
    value = number
  }

  /// Finishes the text. Text that is not a number returns to the last number.
  private func settle() {
    guard isTyped else { return }
    isTyped = false
    if text.trimmingCharacters(in: .whitespaces).isEmpty {
      if !mixed { report(nil) }
      text = ""
    } else if let number = parse() {
      let settled = rules.settle(number)
      report(settled)
      text = format(settled)
    } else {
      showValue()
    }
  }

  private func finish() {
    settle()
    guard let change else { return }
    self.change = nil
    if change.wasMixed || change.start != value { onCommit(value) }
  }

  private func move(_ steps: Double) {
    settle()
    let next = rules.move(value, by: steps)
    guard next != value || mixed else { return }
    report(next)
    text = format(next)
  }

  private func canMove(_ steps: Double) -> Bool {
    guard isEnabled else { return false }
    guard !mixed, let value else { return true }
    return rules.move(value, by: steps) != value
  }

  private func press(_ steps: Double) {
    move(steps)
    finish()
    AccessibilityNotification.Announcement(text).post()
  }

  // MARK: Drag

  /// Content that changes the number when a person drags it along the line.
  @ViewBuilder private func handle(_ content: some View) -> some View {
    let content = content.contentShape(.rect).onTapGesture { isFocused = true }
    if scrub && isEnabled {
      content
        .cfResizePointer()
        .gesture(DragGesture(minimumDistance: 4).onChanged(scrub).onEnded { _ in endDrag() })
    } else {
      content
    }
  }

  private func scrub(_ gesture: DragGesture.Value) {
    if drag == nil {
      finish()
      drag = Drag(
        start: value, wasMixed: mixed, value: value, escape: CfEscapeMonitor { cancelDrag() })
    }
    guard var drag, !drag.isCancelled else { return }
    let distance = direction == .rightToLeft ? -gesture.translation.width : gesture.translation.width
    let steps = (distance / 4).rounded(.towardZero)
    guard steps != drag.steps else { return }
    let next = rules.move(drag.value, by: (steps - drag.steps) * CfPlatform.stepScale)
    drag.steps = steps
    drag.value = next
    self.drag = drag
    report(next)
    text = format(next)
  }

  private func cancelDrag() {
    guard let drag, !drag.isCancelled else { return }
    self.drag?.isCancelled = true
    if !drag.wasMixed {
      value = drag.start
      text = format(drag.start)
    }
  }

  private func endDrag() {
    drag?.escape.stop()
    drag = nil
    finish()
  }

  // MARK: Views

  private var editor: some View {
    TextField(
      text: Binding {
        text
      } set: {
        type($0)
      },
      prompt: prompt.foregroundStyle(.cf(centersPrompt ? \.transparent : \.textMuted))
    ) {
      Text(label)
    }
    .labelsHidden()
    .monospacedDigit()
    .focused($isFocused)
    .onSubmit(finish)
    .onKeyPress(keys: [.upArrow, .downArrow], phases: [.down, .repeat]) { press in
      guard press.modifiers.isDisjoint(with: [.command, .control]) else { return .ignored }
      let scale = press.modifiers.contains(.shift) ? 10 : press.modifiers.contains(.option) ? 0.1 : 1
      move(press.key == .upArrow ? scale : -scale)
      return .handled
    }
    .onKeyPress(.escape) {
      guard isTyped, calculate else { return .ignored }
      isTyped = false
      showValue()
      return .handled
    }
    .cfNumberKeyboard()
    .cfFieldAccessibility(name, required: required, message: error ?? hint)
    .cfFieldTarget()
  }

  /// The stock prompt is always at the start of the field. Assistive apps still read it.
  private var centersPrompt: Bool { theme.style == .cofob && showStepButtons }

  private var prompt: Text {
    guard mixed else { return Text(verbatim: "") }
    return mixedLabel.map { Text($0) } ?? Text("Different values", bundle: .module)
  }

  private var name: LocalizedStringResource {
    unit.map { "\(String(localized: label)), \($0)" } ?? label
  }

  private var cofobField: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusMd)
    return HStack(spacing: metrics.space1) {
      leadingContent
      editor
        .textFieldStyle(.plain)
        .multilineTextAlignment(showsSteps ? .center : .leading)
        .focusEffectDisabled()
        .overlay {
          if centersPrompt && text.isEmpty {
            prompt.foregroundStyle(.cf(\.textMuted)).lineLimit(1).allowsHitTesting(false)
              .accessibilityHidden(true)
          }
        }
      unitText
    }
    .padding(.horizontal, metrics.space2 + (showsSteps ? stepWidth : 0))
    .padding(.vertical, size.paddingBlock(metrics))
    .cfFont(size.font)
    .foregroundStyle(.cf(\.text))
    .frame(minHeight: size.height(metrics))
    .contentShape(.interaction, .rect)
    .onTapGesture { isFocused = true }
    .overlay {
      if showsSteps {
        HStack(spacing: 0) {
          stepButton(-1).buttonStyle(StepButtonStyle(width: stepWidth, isIncrement: false))
          Spacer(minLength: 0)
          stepButton(1).buttonStyle(StepButtonStyle(width: stepWidth, isIncrement: true))
        }
      }
    }
    .background(.cf(isEnabled ? \.surfaceRaised : \.surfaceMuted), in: shape)
    .overlay { shape.strokeBorder(.cf($error ? \.danger : \.borderStrong)) }
    .cfFocusRing(isFocused, cornerRadius: metrics.radiusMd)
    .compositingGroup()
    .opacity(isEnabled ? 1 : 0.7)
    .cfTarget()
    .onGeometryChange(for: Bool.self) { [stepWidth] in
      $0.size.width < 2 * stepWidth + 32
    } action: {
      isNarrow = $0
    }
  }

  /// A field for a few digits has no space for the buttons.
  private var showsSteps: Bool { showStepButtons && !isNarrow }

  private var stepWidth: Double { Swift.max(size.height(metrics), metrics.targetSize) }

  private var systemField: some View {
    HStack(spacing: metrics.space2) {
      leadingContent
      editor.textFieldStyle(.bordered)
      unitText
      if showsSteps {
        #if os(macOS)
          Stepper {
            Text(label)
          } onIncrement: {
            press(1)
          } onDecrement: {
            press(-1)
          }
          .labelsHidden()
        #else
          // The stock stepper is 32 pt high with each control size.
          HStack(spacing: metrics.space1) {
            stepButton(-1).buttonStyle(.bordered).cfTarget()
            stepButton(1).buttonStyle(.bordered).cfTarget()
          }
          // Larger symbols leave too little width for the number.
          .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
          .fixedSize()
          .tint(.secondary)
          .foregroundStyle(.cf(\.text))
        #endif
      }
    }
    .cfFont(size.font)
    .controlSize(CfPlatform.controlSize(size, density: theme.density))
    .cfTarget()
    .onGeometryChange(for: Bool.self) { [stepWidth] in
      $0.size.width < 2 * stepWidth + 32
    } action: {
      isNarrow = $0
    }
  }

  @ViewBuilder private var leadingContent: some View {
    if Leading.self != EmptyView.self {
      handle(
        leading.cfFont(size.font, weight: .semibold).foregroundStyle(.cf(\.textMuted))
          .frame(minWidth: metrics.space4)
      )
      .accessibilityHidden(true)
    }
  }

  @ViewBuilder private var unitText: some View {
    if let unit { Text(verbatim: unit).foregroundStyle(.cf(\.textMuted)).accessibilityHidden(true) }
  }

  private func stepButton(_ steps: Double) -> some View {
    Button {
      press(steps)
    } label: {
      Image(systemName: steps < 0 ? "minus" : "plus")
        // The symbols have different heights, and a stock button follows its symbol.
        .frame(minHeight: theme.style == .system ? metrics.icon4_5 : nil)
    }
    .buttonRepeatBehavior(.enabled)
    .disabled(!canMove(steps))
    // The arrow keys do the same in the field.
    .focusable(false)
    .accessibilityLabel(stepLabel(steps))
  }

  private func stepLabel(_ steps: Double) -> Text {
    if let label = steps < 0 ? decrementLabel : incrementLabel { return Text(label) }
    return steps < 0
      ? Text("Decrease \(Text(label))", bundle: .module) : Text("Increase \(Text(label))", bundle: .module)
  }
}

private struct StepButtonStyle: ButtonStyle {
  let width: Double
  let isIncrement: Bool

  func makeBody(configuration: Configuration) -> some View {
    StepButtonBody(width: width, isIncrement: isIncrement, configuration: configuration)
  }
}

private struct StepButtonBody: View {
  let width: Double
  let isIncrement: Bool
  let configuration: ButtonStyleConfiguration

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @State private var isHovered = false

  var body: some View {
    let isActive = isEnabled && (isHovered || configuration.isPressed)
    configuration.label
      .cfFont(\.fontMd, weight: .semibold)
      .foregroundStyle(.cf(isActive ? \.accent : isEnabled ? \.textMuted : \.textSubtle))
      .opacity(isEnabled ? 1 : 0.55)
      .frame(width: width)
      .frame(maxHeight: .infinity)
      .background(.cf(isActive ? \.accentSoft : \.transparent), in: shape)
      .overlay(alignment: isIncrement ? .leading : .trailing) {
        Rectangle().fill(.cf(\.border)).frame(width: 1)
      }
      .cfTargetOverflow()
      .onHover { isHovered = $0 }
      .cfAnimation(.cfFast, value: isActive)
  }

  /// The corners of the field.
  private var shape: UnevenRoundedRectangle {
    let attachment = CfButtonAttachment(axis: .horizontal, isFirst: !isIncrement, isLast: isIncrement)
    return UnevenRoundedRectangle(cornerRadii: attachment.radii(metrics.radiusMd))
  }
}
