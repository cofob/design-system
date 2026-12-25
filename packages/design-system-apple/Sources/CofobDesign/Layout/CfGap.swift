import SwiftUI

/// The space between the parts of a layout.
public enum CfGap: String, Sendable, CaseIterable {
  case none, xs, sm, md, lg, xl

  /// The space between views in a row.
  func inline(_ metrics: CfMetrics) -> Double {
    switch self {
    case .none: 0
    case .xs: metrics.space1
    case .sm: metrics.space2
    case .md: metrics.space3
    case .lg: metrics.space6
    case .xl: metrics.space10
    }
  }

  /// The space between blocks.
  func block(_ metrics: CfMetrics) -> Double {
    switch self {
    case .none: 0
    case .xs: metrics.space1
    case .sm: metrics.space2
    case .md: metrics.space4
    case .lg: metrics.space8
    case .xl: metrics.space12
    }
  }
}

/// The position of the views across the direction of a layout.
public enum CfAlign: String, Sendable, CaseIterable {
  case start, center, end, stretch
}
