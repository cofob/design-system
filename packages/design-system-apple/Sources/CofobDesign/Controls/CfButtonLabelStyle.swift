import SwiftUI

/// The icon and the text of a button. A spinner takes the place of the icon while the button is loading.
public struct CfButtonLabelStyle: LabelStyle {
  let iconPlacement: HorizontalEdge

  @Environment(\.cfLoading) private var loading
  @Environment(\.cfMetrics) private var metrics

  public func makeBody(configuration: Configuration) -> some View {
    HStack(spacing: metrics.space2) {
      if iconPlacement == .leading, !loading { configuration.icon }
      configuration.title
      if iconPlacement == .trailing, !loading { configuration.icon }
    }
    // Not the line height of the text around the button.
    .lineHeight(nil)
    // With two elements in its label, a button does not report the focus to assistive apps.
    .accessibilityElement(children: .ignore)
    .accessibilityLabel { _ in configuration.title }
  }
}

extension LabelStyle where Self == CfButtonLabelStyle {
  /// Puts the icon after the text.
  public static var cfEndIcon: CfButtonLabelStyle { CfButtonLabelStyle(iconPlacement: .trailing) }
}
