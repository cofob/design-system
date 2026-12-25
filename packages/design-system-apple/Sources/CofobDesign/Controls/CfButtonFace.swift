import SwiftUI

struct CfButtonColors {
  var text: CfColor.Token
  var background: CfColor.Token
  var hover: CfColor.Token
  var border: CfColor.Token?
}

/// The place of a control in a group of attached controls.
struct CfButtonAttachment: Equatable {
  let axis: Axis
  let isFirst: Bool
  let isLast: Bool

  func radii(_ radius: Double) -> RectangleCornerRadii {
    let start = isFirst ? radius : 0
    let end = isLast ? radius : 0
    return axis == .horizontal
      ? RectangleCornerRadii(topLeading: start, bottomLeading: start, bottomTrailing: end, topTrailing: end)
      : RectangleCornerRadii(topLeading: start, bottomLeading: end, bottomTrailing: end, topTrailing: start)
  }
}

/// The drawing of all controls that look like a button in the `cofob` style.
struct CfButtonFace<Label: View>: View {
  let colors: CfButtonColors
  let height: Double
  var width: Double?
  var padding = 0.0
  var radius: Double?
  let isPressed: Bool
  let label: Label

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfAttachment) private var attachment
  @Environment(\.cfLoading) private var loading
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.isFocused) private var isFocused
  @State private var isHovered = false
  @ScaledMetric(relativeTo: .body) private var textScale = 1.0

  var body: some View {
    let radius = radius ?? metrics.radiusMd
    let shape = UnevenRoundedRectangle(
      cornerRadii: (attachment ?? CfButtonAttachment(axis: .horizontal, isFirst: true, isLast: true)).radii(
        radius))
    let isHighlighted = isHovered && isEnabled && !loading
    label
      .foregroundStyle(.cf(colors.text))
      .padding(.horizontal, padding)
      // Only large text is so high that the padding changes the button.
      .padding(.vertical, metrics.controlPaddingBlockSm * textScale)
      .frame(minWidth: width.map { CGFloat($0) }, minHeight: height)
      .background(.cf(isHighlighted ? colors.hover : colors.background), in: shape)
      .overlay { if let border { shape.strokeBorder(.cf(border)) } }
      .overlay(alignment: attachment?.axis == .vertical ? .top : .leading) { if border == nil { divider } }
      .overlay { if isPressed && !loading { shape.strokeBorder(.cf(colors.text)).opacity(0.28) } }
      .cfFocusRing(isFocused, cornerRadius: radius)
      .cfAnimation(.cfFast, value: isHighlighted)
      .compositingGroup()
      .opacity(isEnabled ? 1 : 0.55)
      .cfTarget()
      .contentShape(.rect)
      .onHover { isHovered = $0 }
      .preference(key: CfRaised.self, value: isFocused || isHighlighted)
  }

  private var border: CfColor.Token? {
    if let border = colors.border { return border }
    // An attached button without a border needs a line to its neighbors.
    if attachment != nil, colors.background == \CfPalette.transparent { return \CfPalette.border }
    return nil
  }

  /// The line between two attached buttons with a solid color.
  @ViewBuilder private var divider: some View {
    if let attachment, !attachment.isFirst {
      Rectangle()
        .fill(.cf(colors.text))
        .opacity(0.45)
        .frame(
          width: attachment.axis == .horizontal ? 1 : nil, height: attachment.axis == .vertical ? 1 : nil)
    }
  }
}

/// A control that must be above its neighbors in a group.
struct CfRaised: PreferenceKey {
  static let defaultValue = false

  static func reduce(value: inout Bool, nextValue: () -> Bool) { value = value || nextValue() }
}

extension CfPalette {
  var transparent: CfRGBA { 0x0000_0000 }
}

extension EnvironmentValues {
  @Entry var cfLoading = false
  @Entry var cfAttachment: CfButtonAttachment?
  /// The color of the text and the border of a secondary or a ghost button.
  @Entry var cfButtonTone: CfTone?
  /// A `ControlGroup` draws the buttons inside.
  @Entry var cfInControlGroup = false
}
