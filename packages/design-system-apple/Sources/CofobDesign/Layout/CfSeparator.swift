import SwiftUI

extension View {
  /// Gives a `Divider` the border color of the design system. It is vertical in an `HStack` and in a `CfInline`.
  public func cfSeparator() -> some View { modifier(CfSeparator()) }
}

private struct CfSeparator: ViewModifier {
  @Environment(\.cofobTheme) private var theme

  func body(content: Content) -> some View {
    // The line of the OS is transparent, so it must not show below the color.
    if theme.style == .cofob { content.hidden().overlay(.cf(\.border)) } else { content }
  }
}
