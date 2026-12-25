import SwiftUI

/// Buttons that stay on. A person can turn off the last one.
public struct CfToggleGroup<Value: Hashable & Sendable>: View {
  let label: LocalizedStringResource
  let isOn: (Value) -> Binding<Bool>
  let options: [CfOption<Value>]
  let size: CfIconSize
  let iconOnly: Bool

  @Environment(\.cofobTheme) private var theme
  @FocusState private var focused: Value?

  /// One option or none.
  ///
  /// - Parameters:
  ///   - label: The name of the group for assistive apps.
  ///   - iconOnly: The labels are tooltips and names for assistive apps.
  public init(
    _ label: LocalizedStringResource, selection: Binding<Value?>, options: [CfOption<Value>],
    size: CfIconSize = .md, iconOnly: Bool = false
  ) {
    self.label = label
    self.options = options
    self.size = size
    self.iconOnly = iconOnly
    isOn = { value in
      Binding {
        selection.wrappedValue == value
      } set: { isOn in
        selection.wrappedValue = isOn ? value : nil
      }
    }
  }

  /// Several options.
  public init(
    _ label: LocalizedStringResource, selection: Binding<Set<Value>>, options: [CfOption<Value>],
    size: CfIconSize = .md, iconOnly: Bool = false
  ) {
    self.label = label
    self.options = options
    self.size = size
    self.iconOnly = iconOnly
    isOn = { value in
      Binding {
        selection.wrappedValue.contains(value)
      } set: { isOn in
        if isOn { selection.wrappedValue.insert(value) } else { selection.wrappedValue.remove(value) }
      }
    }
  }

  public var body: some View {
    Group {
      switch theme.style {
      case .cofob: CfInline(gap: .xs) { items }
      case .system:
        #if os(iOS)
          // The stock group is 31 pt high with each control size.
          CfInline(gap: .xs) { items }
        #else
          // The group ignores the size of the buttons inside.
          ControlGroup { items }.controlSize(size.controlSize(density: theme.density)).fixedSize()
        #endif
      }
    }
    .onKeyPress(keys: [.leftArrow, .rightArrow, .home, .end], action: move)
    .accessibilityElement(children: .contain)
    .accessibilityLabel(Text(label))
  }

  private var items: some View {
    ForEach(options) { option in
      Toggle(isOn: isOn(option.value)) { option.content }
        .toggleStyle(CfToggleButtonStyle(size: size, iconOnly: iconOnly, isSoft: true))
        .focused($focused, equals: option.value)
        .disabled(option.isDisabled)
        .optionalHelp(option.help ?? (iconOnly ? option.label : nil))
    }
  }

  @Environment(\.layoutDirection) private var direction

  private func move(_ press: KeyPress) -> KeyPress.Result {
    let values = options.filter { !$0.isDisabled }.map(\.value)
    guard press.modifiers.isDisjoint(with: [.command, .option, .control]),
      let index = focused.flatMap(values.firstIndex)
    else { return .ignored }
    let forward: KeyEquivalent = direction == .rightToLeft ? .leftArrow : .rightArrow
    switch press.key {
    case .home: focused = values.first
    case .end: focused = values.last
    case forward: focused = values[(index + 1) % values.count]
    default: focused = values[(index + values.count - 1) % values.count]
    }
    return .handled
  }
}
