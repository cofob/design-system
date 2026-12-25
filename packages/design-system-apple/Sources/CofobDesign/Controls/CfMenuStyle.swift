import SwiftUI

/// The look of the button of a menu: `Menu("More") {}.menuStyle(.cf())`.
public struct CfMenuStyle: MenuStyle {
  let variant: CfButtonVariant
  let size: CfControlSize

  @Environment(\.cofobTheme) private var theme

  public func makeBody(configuration: Configuration) -> some View {
    switch theme.style {
    case .cofob:
      Menu(configuration)
        .menuStyle(.button)
        .buttonStyle(CofobButtonStyle(style: .cf(variant, size: size)))
        .menuIndicator(.hidden)
        .cfFont(size.font, weight: .semibold)
        .focusEffectDisabled()
        .fixedSize()
    case .system:
      Menu(configuration)
        .menuStyle(.button)
        .modifier(CfSystemButtonStyle(variant: variant))
        .cfFont(size.font, weight: .medium)
        .controlSize(CfPlatform.controlSize(size, density: theme.density))
        .fixedSize()
        .cfTarget()
    }
  }
}

extension MenuStyle where Self == CfMenuStyle {
  public static func cf(_ variant: CfButtonVariant = .secondary, size: CfControlSize = .md) -> CfMenuStyle {
    CfMenuStyle(variant: variant, size: size)
  }
}
