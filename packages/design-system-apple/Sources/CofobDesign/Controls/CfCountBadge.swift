import SwiftUI

extension View {
  /// A count at the corner of an icon button or an avatar. It shows `99+` for more than 99, and nothing for 0.
  ///
  /// - Parameter label: The text for assistive apps. The default is the number.
  public func cfCountBadge(_ count: Int, label: LocalizedStringResource? = nil) -> some View {
    modifier(
      CfCornerBadge(
        text: count > 0 ? count > 99 ? "99+" : String(count) : nil, isDot: false,
        label: label.map { Text($0) }))
  }

  /// A dot at the corner of an icon button or an avatar.
  ///
  /// - Parameter label: The text for assistive apps. The default is "New".
  public func cfDotBadge(_ isVisible: Bool = true, label: LocalizedStringResource? = nil) -> some View {
    modifier(
      CfCornerBadge(
        text: isVisible ? "" : nil, isDot: true,
        label: label.map { Text($0) } ?? Text("New", bundle: .module)))
  }
}

private struct CfCornerBadge: ViewModifier {
  let text: String?
  let isDot: Bool
  let label: Text?

  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    if let text {
      content
        .overlay(alignment: .topTrailing) {
          badge(text)
            .offset(x: inset, y: -inset)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
        // Without the badge.
        .contentShape(.accessibility, .rect)
        .accessibilityLabel { name in
          name
          label ?? Text(verbatim: text)
        }
    } else {
      content
    }
  }

  private var inset: Double { isDot ? 4 : 8 }

  private func badge(_ text: String) -> some View {
    let size = isDot ? 10 * metrics.densityScale : metrics.icon4_5
    return Text(verbatim: text)
      .font(.custom(CfFontWeight.bold.fontName, size: max(10, 11 * metrics.densityScale)).monospacedDigit())
      .foregroundStyle(.cf(\.accentContrast))
      .fixedSize()
      .padding(.horizontal, isDot ? 0 : 4)
      .frame(minWidth: size, maxWidth: isDot ? size : nil, minHeight: size, maxHeight: isDot ? size : nil)
      .background(.cf(\.accent), in: .capsule)
      .background { Capsule().inset(by: -2).fill(.cf(\.canvas)) }
      // A larger badge would hide the control.
      .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
  }
}
