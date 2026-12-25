import SwiftUI

/// The look of the button of a menu: `Menu("More") {}.menuStyle(.cf())`, or `.cfIcon()` for a square button with an icon.
public struct CfMenuStyle: MenuStyle {
  let variant: CfButtonVariant
  let size: CfControlSize

  /// Only an icon. The title is the name for assistive apps.
  var iconSize: CfIconSize?
  var tone: CfTone?

  @Environment(\.cofobTheme) private var theme
  /// Large text needs more than one line.
  @Environment(\.dynamicTypeSize) private var textSize

  public func makeBody(configuration: Configuration) -> some View {
    if let iconSize {
      icon(configuration, size: iconSize)
    } else {
      button(configuration)
    }
  }

  @ViewBuilder private func icon(_ configuration: Configuration, size: CfIconSize) -> some View {
    let menu = Menu(configuration).menuStyle(.button).menuIndicator(.hidden).labelStyle(.iconOnly)
    switch theme.style {
    case .cofob:
      menu.buttonStyle(CofobIconButtonStyle(style: .cfIcon(variant, size: size, tone: tone)))
        .focusEffectDisabled()
        .fixedSize()
    case .system:
      menu
        .modifier(CfSystemButtonStyle(variant: variant))
        .modifier(CfSystemTone(tone: tone))
        .controlSize(size.controlSize(density: theme.density))
        .fixedSize()
        .cfTarget()
    }
  }

  @ViewBuilder private func button(_ configuration: Configuration) -> some View {
    switch theme.style {
    case .cofob:
      Menu(configuration)
        .menuStyle(.button)
        .buttonStyle(CofobButtonStyle(style: .cf(variant, size: size)))
        .menuIndicator(.hidden)
        .cfFont(size.font, weight: .semibold)
        .focusEffectDisabled()
        .fixedSize(horizontal: !textSize.isAccessibilitySize, vertical: true)
    case .system:
      Menu(configuration)
        .menuStyle(.button)
        .modifier(CfSystemButtonStyle(variant: variant))
        .cfFont(size.font, weight: .medium)
        .controlSize(CfPlatform.controlSize(size, density: theme.density))
        .fixedSize(horizontal: !textSize.isAccessibilitySize, vertical: true)
        .cfTarget()
    }
  }
}

extension MenuStyle where Self == CfMenuStyle {
  public static func cf(_ variant: CfButtonVariant = .secondary, size: CfControlSize = .md) -> CfMenuStyle {
    CfMenuStyle(variant: variant, size: size)
  }

  /// - Parameter tone: The color of the icon of a secondary or a ghost button.
  public static func cfIcon(
    _ variant: CfButtonVariant = .secondary, size: CfIconSize = .md, tone: CfTone? = nil
  ) -> CfMenuStyle {
    CfMenuStyle(variant: variant, size: .md, iconSize: size, tone: tone)
  }
}
