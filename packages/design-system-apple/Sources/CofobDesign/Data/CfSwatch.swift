import SwiftUI

/// The name of a color or a material with samples before it: `CfSwatch("Walnut", colors: [walnut])`.
public struct CfSwatch: View {
  let name: LocalizedStringResource
  let colors: [Color]

  @ScaledMetric(relativeTo: .body) private var size = 14
  @Environment(\.cfMetrics) private var metrics

  public init(_ name: LocalizedStringResource, colors: [Color]) {
    self.name = name
    self.colors = colors
  }

  public var body: some View {
    HStack(spacing: metrics.space2) {
      HStack(spacing: 0) {
        ForEach(colors.indices, id: \.self) { colors[$0].frame(width: size, height: size) }
      }
      .clipShape(.capsule)
      .overlay { Capsule().strokeBorder(.cf(\.borderStrong)) }
      .accessibilityHidden(true)
      Text(name)
    }
  }
}
