import SwiftUI

/// One choice from a list. Without a choice the selection is `nil`.
public struct CfRadioGroup<Value: Hashable & Sendable, Content: View>: View {
  let label: LocalizedStringResource
  @Binding var selection: Value
  let options: [CfOption<Value>]
  let size: CfControlSize
  let axis: Axis
  let description: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let labelHidden: Bool
  let content: Content

  @Environment(\.cofobTheme) private var theme

  /// - Parameter content: More choices after the options. Views with a `tag(_:)` are the labels of radio buttons.
  ///   The group shows other views below them, such as a field for one of the choices.
  public init(
    _ label: LocalizedStringResource, selection: Binding<Value>, options: [CfOption<Value>] = [],
    size: CfControlSize = .md, axis: Axis = .vertical, description: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil, labelHidden: Bool = false,
    @ViewBuilder content: () -> Content = { EmptyView() }
  ) {
    self.label = label
    _selection = selection
    self.options = options
    self.size = size
    self.axis = axis
    self.description = description
    _error = CfFieldError(error)
    self.labelHidden = labelHidden
    self.content = content()
  }

  public var body: some View {
    Group(subviews: content) { subviews in
      let custom = subviews.filter { value(of: $0) != nil }
      CfChoiceGroup(label: label, description: description, error: error, labelHidden: labelHidden) {
        if theme.style == .system && CfPlatform.hasStockChoices {
          stock(custom)
        } else {
          DrawnRadios(
            selection: $selection, options: options, custom: custom, value: value(of:), size: size, axis: axis
          )
        }
        ForEach(subviews.filter { value(of: $0) == nil }) { $0 }
      }
    }
    .environment(\.cfIsInvalid, $error)
  }

  private func value(of view: Subview) -> Value? { view.containerValues.tag(for: Value.self) }

  private func stock(_ custom: [Subview]) -> some View {
    Picker(selection: $selection) {
      ForEach(options) { option in
        stockLabel(option).tag(option.value).selectionDisabled(option.isDisabled)
      }
      ForEach(custom) { $0 }
    } label: {
      Text(label)
    }
    .cfStockRadioGroup(isHorizontal: axis == .horizontal)
    .labelsHidden()
    .cfFont(size.font)
    .controlSize(CfPlatform.controlSize(size, density: theme.density))
  }

  /// A second view would be a second radio button.
  private func stockLabel(_ option: CfOption<Value>) -> Text {
    guard let description = option.description else { return Text(option.label) }
    return Text("\(Text(option.label))\n\(Text(description).foregroundStyle(.cf(\.textMuted)))")
  }
}

/// Radio buttons with one focus stop and arrow keys, like the stock control of the Mac.
private struct DrawnRadios<Value: Hashable & Sendable>: View {
  @Binding var selection: Value
  let options: [CfOption<Value>]
  /// Labels with the values from `value`.
  let custom: [Subview]
  let value: (Subview) -> Value?
  let size: CfControlSize
  let axis: Axis

  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.layoutDirection) private var direction
  @FocusState private var isFocused: Bool

  var body: some View {
    CfChoiceStack(axis: axis) {
      ForEach(options) { option in
        row(option.value) { option.choiceLabel }.disabled(option.isDisabled)
      }
      ForEach(custom) { view in
        if let value = value(view) { row(value) { view } }
      }
    }
    .focusable(isEnabled, interactions: .activate)
    .focused($isFocused)
    .focusEffectDisabled()
    .onKeyPress(
      keys: [.leftArrow, .rightArrow, .upArrow, .downArrow, .home, .end, .space], action: move)
  }

  /// The values that a person can select.
  private var values: [Value] {
    options.filter { !$0.isDisabled }.map(\.value) + custom.compactMap(value)
  }

  private func row(_ value: Value, @ViewBuilder label: () -> some View) -> some View {
    let values = values
    let focused = values.contains(selection) ? selection : values.first
    return RadioRow(
      label: label(), isSelected: value == selection, isFocused: isFocused && value == focused, size: size
    ) {
      selection = value
    }
  }

  private func move(_ press: KeyPress) -> KeyPress.Result {
    let values = values
    guard press.modifiers.isDisjoint(with: [.command, .option, .control]), !values.isEmpty else {
      return .ignored
    }
    let forward: KeyEquivalent = direction == .rightToLeft ? .leftArrow : .rightArrow
    let index = values.firstIndex(of: selection)
    let next =
      switch press.key {
      case .home: 0
      case .end: values.count - 1
      case .space: index ?? 0
      case forward, .downArrow: index.map { ($0 + 1) % values.count } ?? 0
      default: index.map { ($0 + values.count - 1) % values.count } ?? values.count - 1
      }
    selection = values[next]
    return .handled
  }
}

private struct RadioRow<Label: View>: View {
  let label: Label
  let isSelected: Bool
  let isFocused: Bool
  let size: CfControlSize
  let select: () -> Void

  var body: some View {
    CfChoiceLabel(size: size, label: label) {
      CfChoiceMark(shape: .radio, state: isSelected ? .on : .off, scale: $0, isFocused: isFocused)
    }
    .onTapGesture(perform: select)
    .accessibilityElement(children: .combine)
    .accessibilityAddTraits(isSelected ? [.isButton, .isSelected] : .isButton)
    .accessibilityAction(.default, select)
  }
}
