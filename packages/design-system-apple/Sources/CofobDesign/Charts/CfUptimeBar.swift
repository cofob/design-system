import SwiftUI

/// One period of `CfUptimeBar`, for example a day.
public struct CfUptimePeriod: Sendable {
  let label: String
  let status: String
  let tone: CfTone
  let description: String?

  /// - Parameters:
  ///   - label: The name of the period, for example `3 December`.
  ///   - status: The status as text. The summary counts equal texts.
  ///   - description: More details, for example `14 minutes`.
  public init(_ label: String, status: String, tone: CfTone = .neutral, description: String? = nil) {
    self.label = label
    self.status = status
    self.tone = tone
    self.description = description
  }

  var text: String { "\(label): \(status)" + (description.map { ", \($0)" } ?? "") }

  /// A problem is higher, so the color is not the only sign.
  var height: Double {
    switch tone {
    case .neutral: 0.35
    case .accent, .info, .success: 0.6
    case .warning: 0.8
    case .danger: 1
    }
  }
}

/// One status for each period:
///
/// ```swift
/// CfUptimeBar("API", periods: days, valueLabel: "99.97%")
/// ```
///
/// The pointer, a finger, and the arrow keys show the details of a period in place of the summary.
public struct CfUptimeBar: View {
  let label: LocalizedStringResource
  let periods: [CfUptimePeriod]
  let valueLabel: LocalizedStringResource?
  let summary: LocalizedStringResource?

  @Environment(\.cfMetrics) private var metrics
  @State private var active: Int?

  /// - Parameters:
  ///   - valueLabel: A text next to the label, for example `99.97%`.
  ///   - summary: The text below the bar. The default is the number of periods with each status.
  public init(
    _ label: LocalizedStringResource, periods: [CfUptimePeriod],
    valueLabel: LocalizedStringResource? = nil, summary: LocalizedStringResource? = nil
  ) {
    self.label = label
    self.periods = periods
    self.valueLabel = valueLabel
    self.summary = summary
  }

  public var body: some View {
    let shown = active.flatMap { periods.indices.contains($0) ? periods[$0] : nil }
    VStack(alignment: .leading, spacing: metrics.space2) {
      CfMeterHeader {
        Text(label)
      } value: {
        if let valueLabel { Text(valueLabel) }
      }
      if !periods.isEmpty { bar }
      // The summary keeps its place, so the page does not move.
      summaryText.opacity(shown == nil ? 1 : 0)
        // The bar has this text for assistive apps.
        .overlay(alignment: .topLeading) {
          if let shown { Text(verbatim: shown.text).accessibilityHidden(true) }
        }
        .cfFont(\.fontSm)
        .foregroundStyle(.cf(\.textMuted))
    }
  }

  private var current: Int { min(active ?? periods.count - 1, periods.count - 1) }

  private var summaryText: Text {
    summary.map { Text($0) } ?? Text(verbatim: Self.summary(of: periods))
  }

  private var bar: some View {
    GeometryReader { geometry in
      let size = geometry.size
      let gap = size.width >= 512 ? 2.0 : 1.0
      let width = (size.width - gap * Double(periods.count - 1)) / Double(periods.count)
      Canvas { context, size in
        for (index, period) in periods.enumerated() {
          let height = size.height * period.height
          let box = CGRect(
            x: Double(index) * (width + gap), y: size.height - height, width: width, height: height)
          context.fill(Path(roundedRect: box, cornerRadius: 1), with: .style(.cf(period.tone.chart)))
        }
      }
      .flipsForRightToLeftLayoutDirection(true)
      .overlay(alignment: .bottomLeading) {
        if let active, periods.indices.contains(active) {
          // The outline is outside of the period, also at the edge of the bar.
          RoundedRectangle(cornerRadius: 3).strokeBorder(.cf(\.textStrong), lineWidth: 2)
            .padding(-3)
            .frame(width: max(0, width), height: size.height * periods[active].height)
            .offset(x: Double(active) * (width + gap))
        }
      }
    }
    .frame(height: metrics.space8)
    .frame(minHeight: metrics.targetSize)
    .modifier(
      CfChartCursor<CfChartDescriptor>(
        label: Text(label), value: Text(verbatim: periods[current].text), descriptor: nil, index: current,
        count: periods.count,
        isTemporary: true, move: { active = $0 },
        place: { min(periods.count - 1, Int($0 * Double(periods.count))) })
    )
  }

  /// The number of periods with each status, for example `Operational: 88, Degraded: 2`.
  nonisolated static func summary(of periods: [CfUptimePeriod]) -> String {
    var counts: [(status: String, count: Int)] = []
    for period in periods {
      if let index = counts.firstIndex(where: { $0.status == period.status }) {
        counts[index].count += 1
      } else {
        counts.append((period.status, 1))
      }
    }
    // `sorted` keeps the order of equal counts only with the index.
    return counts.enumerated()
      .sorted { ($1.element.count, $0.offset) < ($0.element.count, $1.offset) }
      .map { "\($0.element.status): \($0.element.count)" }.joined(separator: ", ")
  }
}
