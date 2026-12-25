import SwiftUI

public enum CfLinkUnderline: String, Sendable, CaseIterable {
  case always, hover, none
}

/// The look of a link: `Link("Blog", destination: url).buttonStyle(.cfLink())`. It also works for a `Button`.
///
/// A link inside a sentence is Markdown: `Text("Read the [guide](https://example.com).").cfText()`.
public struct CfLinkStyle: ButtonStyle {
  let underline: CfLinkUnderline
  let quiet: Bool

  public func makeBody(configuration: Configuration) -> some View {
    CfLinkBody(underline: underline, quiet: quiet, label: configuration.label)
  }
}

extension ButtonStyle where Self == CfLinkStyle {
  /// - Parameter quiet: Keeps the color of the text around the link and underlines it.
  public static func cfLink(underline: CfLinkUnderline = .hover, quiet: Bool = false) -> CfLinkStyle {
    CfLinkStyle(underline: underline, quiet: quiet)
  }
}

private struct CfLinkBody: View {
  let underline: CfLinkUnderline
  let quiet: Bool
  let label: ButtonStyleConfiguration.Label

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.isFocused) private var isFocused
  @State private var isHovered = false

  var body: some View {
    let isActive = (isHovered || isFocused) && isEnabled
    let isUnderlined = quiet || underline == .always || (underline == .hover && isActive)
    label
      .modifier(CfLinkColor(token: quiet ? nil : isActive ? \.accentHover : \.accent))
      .underline(isUnderlined, color: quiet && !isActive ? .secondary : nil)
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusXs)
      .opacity(isEnabled ? 1 : 0.55)
      .cfTarget()
      .contentShape(.rect)
      .onHover { isHovered = $0 }
      .focusEffectDisabled()
      .accessibilityRemoveTraits(.isButton)
      .accessibilityAddTraits(.isLink)
  }
}

private struct CfLinkColor: ViewModifier {
  let token: CfColor.Token?

  func body(content: Content) -> some View {
    if let token { content.foregroundStyle(.cf(token)) } else { content }
  }
}
