import SwiftUI

public enum CfSkeletonVariant: String, Sendable, CaseIterable {
  case text, rectangle, circle
}

/// A gray area in place of content that loads: `CfSkeleton(.circle).frame(width: 48, height: 48)`.
///
/// Assistive apps skip it, so say what loads for the area around it:
/// `accessibilityRepresentation { ProgressView("Loading the profile") }`. For a view that you already have, use the stock
/// `redacted(reason: .placeholder)`.
public struct CfSkeleton: View {
  let variant: CfSkeletonVariant

  @Environment(\.cfMetrics) private var metrics
  @ScaledMetric(relativeTo: .body) private var textHeight = 14

  public init(_ variant: CfSkeletonVariant = .rectangle) {
    self.variant = variant
  }

  public var body: some View {
    let shape =
      variant == .circle ? AnyShape(Circle()) : AnyShape(RoundedRectangle(cornerRadius: metrics.radiusMd))
    CfRepeating(animation: .easeInOut(duration: 0.9), autoreverses: true) { isPale in
      shape.fill(.cf(\.border)).opacity(isPale ? 0.72 : 1)
    }
    .frame(minHeight: variant == .text ? nil : metrics.space4)
    .frame(height: variant == .text ? textHeight : nil)
    .accessibilityHidden(true)
  }
}
