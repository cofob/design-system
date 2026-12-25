import SwiftUI

extension View {
  /// A shadow of the design system. Put it on a view with a background.
  func cfShadow(_ size: CfShadowSize) -> some View { modifier(CfShadowModifier(size: size)) }
}

enum CfShadowSize { case none, xs, sm, md }

private struct CfShadowModifier: ViewModifier {
  let size: CfShadowSize

  @Environment(\.colorScheme) private var scheme

  func body(content: Content) -> some View {
    let first = shadows.first
    let second = shadows.dropFirst().first
    content.modifier(Layer(shadow: first)).modifier(Layer(shadow: second))
  }

  private var shadows: [CfShadow] {
    switch (size, scheme) {
    case (.none, _): []
    case (.xs, .dark): CfConstants.shadowXsDark
    case (.xs, _): CfConstants.shadowXsLight
    case (.sm, .dark): CfConstants.shadowSmDark
    case (.sm, _): CfConstants.shadowSmLight
    case (.md, .dark): CfConstants.shadowMdDark
    case (.md, _): CfConstants.shadowMdLight
    }
  }

  private struct Layer: ViewModifier {
    let shadow: CfShadow?

    func body(content: Content) -> some View {
      // The blur of CSS is twice the radius.
      content.shadow(
        color: shadow.map { Color($0.color) } ?? .clear, radius: (shadow?.blur ?? 0) / 2, x: shadow?.x ?? 0,
        y: shadow?.y ?? 0)
    }
  }
}
