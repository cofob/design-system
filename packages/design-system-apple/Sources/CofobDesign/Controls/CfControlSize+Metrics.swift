import SwiftUI

extension CfControlSize {
  var font: KeyPath<CfMetrics, CfFontSize> & Sendable {
    switch self {
    case .sm: \.fontSm
    case .md: \.fontMd
    case .lg: \.fontLg
    }
  }

  /// The smallest height of a control. Large text makes it higher.
  func height(_ metrics: CfMetrics) -> Double {
    switch self {
    case .sm: metrics.controlHeightSm
    case .md: metrics.controlHeightMd
    case .lg: metrics.controlHeightLg
    }
  }

  func paddingBlock(_ metrics: CfMetrics) -> Double {
    switch self {
    case .sm: metrics.controlPaddingBlockSm
    case .md: metrics.controlPaddingBlockMd
    case .lg: metrics.controlPaddingBlockLg
    }
  }
}
