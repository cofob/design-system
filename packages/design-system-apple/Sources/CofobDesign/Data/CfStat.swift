import SwiftUI

public enum CfTrendDirection: String, Sendable, CaseIterable {
  case up, down, flat

  var systemImage: String {
    switch self {
    case .up: "arrow.up"
    case .down: "arrow.down"
    case .flat: "arrow.right"
    }
  }
}

public enum CfTrendTone: String, Sendable, CaseIterable {
  case neutral, success, danger
}

/// The change of a value in `CfStat`.
public struct CfTrend: Sendable {
  let value: LocalizedStringResource
  let direction: CfTrendDirection
  let tone: CfTrendTone
  let label: LocalizedStringResource?

  /// - Parameters:
  ///   - tone: Whether the change is good. A shorter build time goes down and is a success.
  ///   - label: The text for assistive apps in place of the direction.
  public init(
    _ value: LocalizedStringResource, direction: CfTrendDirection, tone: CfTrendTone = .neutral,
    label: LocalizedStringResource? = nil
  ) {
    self.value = value
    self.direction = direction
    self.tone = tone
    self.label = label
  }

  var spokenDirection: Text {
    if let label { return Text(label) }
    return switch (direction, tone) {
    case (.up, .neutral): Text("Up", bundle: .module)
    case (.up, .success): Text("Up, favorable", bundle: .module)
    case (.up, .danger): Text("Up, unfavorable", bundle: .module)
    case (.down, .neutral): Text("Down", bundle: .module)
    case (.down, .success): Text("Down, favorable", bundle: .module)
    case (.down, .danger): Text("Down, unfavorable", bundle: .module)
    case (.flat, _): Text("No change", bundle: .module)
    }
  }
}

/// One number of a dashboard:
///
/// ```swift
/// CfStat("Storage", value: "\(used, format: .number)", unit: "GB") { Text("of 10 GB") }
/// ```
public struct CfStat<Description: View>: View {
  let label: LocalizedStringResource
  let value: LocalizedStringResource
  let unit: LocalizedStringResource?
  let trend: CfTrend?
  let size: CfControlSize
  let description: Description

  @Environment(\.cfMetrics) private var metrics

  /// - Parameter description: A text or a link after the trend.
  public init(
    _ label: LocalizedStringResource, value: LocalizedStringResource, unit: LocalizedStringResource? = nil,
    trend: CfTrend? = nil, size: CfControlSize = .md,
    @ViewBuilder description: () -> Description = { EmptyView() }
  ) {
    self.label = label
    self.value = value
    self.unit = unit
    self.trend = trend
    self.size = size
    self.description = description()
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: metrics.space1) {
      VStack(alignment: .leading, spacing: metrics.space1) {
        Text(label).cfFont(\.fontSm, weight: .medium).foregroundStyle(.cf(\.textMuted))
        HStack(alignment: .firstTextBaseline, spacing: metrics.space1) {
          Text(value).cfFont(valueFont, weight: .bold).monospacedDigit().foregroundStyle(.cf(\.textStrong))
          if let unit {
            Text(unit)
              .cfFont(size == .lg ? \.fontMd : \.fontSm, weight: .semibold)
              .foregroundStyle(.cf(\.textMuted))
          }
        }
      }
      .accessibilityElement(children: .combine)
      if trend != nil || Description.self != EmptyView.self {
        CfInline(gap: .sm) {
          if let trend { CfTrendView(trend: trend) }
          description.foregroundStyle(.cf(\.textMuted)).tint(CfColor(token: \.accent))
        }
        .cfFont(\.fontSm)
        .padding(.top, metrics.space1)
      }
    }
    .accessibilityElement(children: .contain)
  }

  private var valueFont: KeyPath<CfMetrics, CfFontSize> & Sendable {
    switch size {
    case .sm: \.fontXl
    case .md: \.font2xl
    case .lg: \.font3xl
    }
  }
}

private struct CfTrendView: View {
  let trend: CfTrend

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    HStack(spacing: metrics.space1) {
      Image(systemName: trend.direction.systemImage).imageScale(.small)
      Text(trend.value).monospacedDigit()
      // The color must not be the only sign.
      switch trend.tone {
      case .neutral: EmptyView()
      case .success: Image(systemName: "checkmark").imageScale(.small)
      case .danger: Image(systemName: "exclamationmark").imageScale(.small)
      }
    }
    .cfFont(\.fontXs, weight: .semibold)
    .foregroundStyle(.cf(tone.softText))
    .padding(.horizontal, metrics.space2)
    .padding(.vertical, metrics.space0_5)
    .background(.cf(tone.surface), in: .capsule)
    .overlay { if trend.tone == .neutral { Capsule().strokeBorder(.cf(\.border)) } }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(trend.spokenDirection)
    .accessibilityValue(Text(trend.value))
  }

  private var tone: CfTone {
    switch trend.tone {
    case .neutral: .neutral
    case .success: .success
    case .danger: .danger
    }
  }
}
