import SwiftUI

extension View {
  /// The border and the background of a field in the `cofob` style. The content draws no focus effect.
  /// - Parameter action: What a press next to the editor does. It gives the editor the focus.
  func cfFieldFace(
    size: CfControlSize, isInvalid: Bool, isFocused: Bool, action: (() -> Void)? = nil
  ) -> some View {
    modifier(CfFieldFace(size: size, isInvalid: isInvalid, isFocused: isFocused, action: action))
  }
}

private struct CfFieldFace: ViewModifier {
  let size: CfControlSize
  let isInvalid: Bool
  let isFocused: Bool
  let action: (() -> Void)?

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled

  func body(content: Content) -> some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusMd)
    let field =
      content
      .cfFont(size.font)
      .foregroundStyle(.cf(\.text))
      .padding(.horizontal, metrics.space3)
      .frame(maxWidth: .infinity, minHeight: size.height(metrics), alignment: .leading)
      .background(.cf(isEnabled ? \.surfaceRaised : \.surfaceMuted), in: shape)
      .overlay { shape.strokeBorder(.cf(isInvalid ? \.danger : \.borderStrong)).allowsHitTesting(false) }
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusMd)
      .compositingGroup()
      .opacity(isEnabled ? 1 : 0.7)
    if let action {
      field.cfTarget().contentShape(.rect).onTapGesture(perform: action)
    } else {
      field
    }
  }
}

/// A small button at the end of a field, such as the one that clears it.
struct CfFieldAction: View {
  let label: Text
  let systemImage: String
  /// Nothing comes after the button.
  var isLast = true
  let action: () -> Void

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    Button(action: action) {
      Image(systemName: systemImage)
        .cfFont(\.fontMd)
        .foregroundStyle(.cf(\.textMuted))
        .frame(minWidth: max(metrics.targetSize, metrics.controlHeightXs))
        .cfTargetOverflow()
    }
    .buttonStyle(.plain)
    // The area reaches the edge of the field.
    .padding(.trailing, isLast && theme.style == .cofob ? -metrics.space3 : 0)
    .accessibilityLabel(label)
  }
}
