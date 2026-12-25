import SwiftUI

public enum CfContainerSize: String, Sendable, CaseIterable {
  case narrow, `default`, wide, full
}

extension View {
  /// Limits the width of the content of a page and centers it.
  public func cfContainer(_ size: CfContainerSize = .default) -> some View {
    modifier(CfContainer(size: size))
  }
}

private struct CfContainer: ViewModifier {
  let size: CfContainerSize

  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    content
      .frame(maxWidth: maxWidth, alignment: .leading)
      .padding(.horizontal, size == .full ? 0 : metrics.space4)
      .frame(maxWidth: .infinity)
  }

  private var maxWidth: Double {
    switch size {
    case .narrow: CfConstants.contentNarrow
    case .default: CfConstants.contentDefault
    case .wide: CfConstants.contentWide
    case .full: .infinity
    }
  }
}
