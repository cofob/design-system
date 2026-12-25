import SwiftUI

/// One choice of a few short options. All options are visible.
public struct CfSegmentedControl<Value: Hashable & Sendable>: View {
  let label: LocalizedStringResource
  @Binding var selection: Value
  let options: [CfOption<Value>]
  let size: CfControlSize
  let labelHidden: Bool
  let fullWidth: Bool

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfPalette) private var palette

  /// - Parameters:
  ///   - labelHidden: The label is only the name for assistive apps.
  ///   - fullWidth: Fills the width of the parent.
  public init(
    _ label: LocalizedStringResource, selection: Binding<Value>, options: [CfOption<Value>],
    size: CfControlSize = .md, labelHidden: Bool = false, fullWidth: Bool = false
  ) {
    self.label = label
    _selection = selection
    self.options = options
    self.size = size
    self.labelHidden = labelHidden
    self.fullWidth = fullWidth
  }

  public var body: some View {
    CfFieldScaffold(hint: nil, error: nil, labelHidden: labelHidden) {
      switch theme.style {
      case .cofob:
        CofobSegments(
          label: label, selection: $selection, options: options, size: size, fullWidth: fullWidth)
      case .system:
        Picker(selection: $selection) {
          ForEach(options) { option in
            option.content.tag(option.value).selectionDisabled(option.isDisabled)
          }
        } label: {
          Text(label)
        }
        .pickerStyle(.segmented)
        .labelsHidden()
        .cfFont(size.font, weight: .medium)
        .tint(Color(palette.accentSolid))
        .controlSize(
          CfPlatform.segmentedControlSize(size, density: theme.density, target: metrics.targetSize)
        )
        .buttonSizing(fullWidth ? .flexible : .automatic)
        .fixedSize(horizontal: !fullWidth, vertical: false)
        .cfTarget()
      }
    } label: {
      CfFieldLabel(text: label)
    }
  }
}

private struct CofobSegments<Value: Hashable & Sendable>: View {
  let label: LocalizedStringResource
  @Binding var selection: Value
  let options: [CfOption<Value>]
  let size: CfControlSize
  let fullWidth: Bool

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.layoutDirection) private var direction
  @FocusState private var isFocused: Bool

  var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusMd)
    HStack(spacing: metrics.space0_5) {
      ForEach(options) { option in
        Segment(
          option: option, isSelected: option.value == selection,
          isFocused: isFocused && option.value == selection, size: size, fullWidth: fullWidth
        ) {
          selection = option.value
        }
        .disabled(option.isDisabled)
      }
    }
    .padding(metrics.space0_5 + 1)
    .background(.cf(\.surfaceMuted), in: shape)
    .overlay { shape.strokeBorder(.cf(\.border)) }
    // One focus stop with arrow keys, like the stock control.
    .focusable(isEnabled, interactions: .activate)
    .focused($isFocused)
    .focusEffectDisabled()
    .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow, .home, .end], action: move)
    .accessibilityElement(children: .contain)
    .accessibilityLabel(Text(label))
  }

  private func move(_ press: KeyPress) -> KeyPress.Result {
    guard press.modifiers.isDisjoint(with: [.command, .option, .control]) else { return .ignored }
    let values = options.filter { !$0.isDisabled }.map(\.value)
    let forward: KeyEquivalent = direction == .rightToLeft ? .leftArrow : .rightArrow
    let index = values.firstIndex(of: selection)
    let next: Int
    switch press.key {
    case .home: next = 0
    case .end: next = values.count - 1
    case forward, .downArrow: next = index.map { ($0 + 1) % values.count } ?? 0
    default: next = index.map { ($0 + values.count - 1) % values.count } ?? values.count - 1
    }
    if values.indices.contains(next) { selection = values[next] }
    return .handled
  }
}

private struct Segment<Value: Hashable & Sendable>: View {
  let option: CfOption<Value>
  let isSelected: Bool
  let isFocused: Bool
  let size: CfControlSize
  let fullWidth: Bool
  let select: () -> Void

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @State private var isHovered = false

  var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusSm)
    option.content
      .labelStyle(CfButtonLabelStyle(iconPlacement: .leading))
      .cfFont(size.font, weight: .semibold)
      .foregroundStyle(.cf(isSelected ? \.accent : isHovered && isEnabled ? \.textStrong : \.textMuted))
      .multilineTextAlignment(.center)
      .padding(.horizontal, padding)
      .frame(
        maxWidth: fullWidth ? .infinity : nil, minHeight: size.height(metrics) - 2 * metrics.space0_5 - 2
      )
      .background {
        if isSelected {
          shape.fill(.cf(\.surfaceRaised)).shadow(color: .black.opacity(0.05), radius: 1, y: 1)
        }
      }
      .overlay { if isSelected { shape.strokeBorder(.cf(\.accent)) } }
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusSm)
      .opacity(isEnabled ? 1 : 0.55)
      .cfTarget()
      .contentShape(.rect)
      .onHover { isHovered = $0 }
      .onTapGesture(perform: select)
      .optionalHelp(option.help)
      .accessibilityElement(children: .combine)
      .accessibilityAddTraits(isSelected ? [.isButton, .isSelected] : .isButton)
      .accessibilityAction(.default, select)
  }

  private var padding: Double {
    switch size {
    case .sm: metrics.space3
    case .md: metrics.space4
    case .lg: metrics.space5
    }
  }
}

extension View {
  @ViewBuilder func optionalHelp(_ text: LocalizedStringResource?) -> some View {
    if let text { help(Text(text)) } else { self }
  }
}
