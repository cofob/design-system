import SwiftUI

/// A measurement in a known range, such as disk space. It is a stock `Gauge` for assistive apps:
///
/// ```swift
/// CfMeter("Media", value: 390, in: 0...500, low: 350, high: 450, optimum: 0, valueLabel: "390 of 500 GB")
/// ```
///
/// With limits the bar is green, yellow, or red. `optimum` is a value in the good part of the range.
public struct CfMeter: View {
  let label: LocalizedStringResource
  let value: Double
  let range: ClosedRange<Double>
  let low: Double?
  let high: Double?
  let optimum: Double?
  let valueLabel: LocalizedStringResource?
  let labelHidden: Bool
  let showValue: Bool
  let showThresholds: Bool

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - valueLabel: The text in place of the percentage.
  ///   - labelHidden: The label is only the name for assistive apps.
  ///   - showThresholds: Marks at `low` and `high`.
  public init(
    _ label: LocalizedStringResource, value: Double, in range: ClosedRange<Double> = 0...100,
    low: Double? = nil, high: Double? = nil, optimum: Double? = nil,
    valueLabel: LocalizedStringResource? = nil, labelHidden: Bool = false, showValue: Bool = true,
    showThresholds: Bool = true
  ) {
    self.label = label
    self.value = min(max(value, range.lowerBound), range.upperBound)
    self.range = range
    self.low = low
    self.high = high
    self.optimum = optimum
    self.valueLabel = valueLabel
    self.labelHidden = labelHidden
    self.showValue = showValue
    self.showThresholds = showThresholds
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: metrics.space2) {
      if !labelHidden || showValue {
        CfMeterHeader {
          if !labelHidden { Text(label) }
        } value: {
          if showValue { valueText }
        }
      }
      bar.overlay { if showThresholds { marks } }
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(Text(label))
    .accessibilityValue(valueText)
  }

  private var valueText: Text {
    valueLabel.map { Text($0) } ?? Text(fraction(value), format: .percent.precision(.fractionLength(0)))
  }

  @ViewBuilder private var bar: some View {
    switch theme.style {
    case .system:
      Gauge(value: value, in: range) { EmptyView() }
        .gaugeStyle(.linearCapacity)
        .labelsHidden()
        .tint(CfColor(token: color))
    case .cofob: CfBar(fraction: fraction(value), color: color)
    }
  }

  private var marks: some View {
    GeometryReader { geometry in
      ForEach([low, high].compactMap { $0 }, id: \.self) { limit in
        Rectangle()
          .fill(.cf(\.textStrong))
          .frame(width: 2, height: geometry.size.height + 6)
          .padding(.leading, geometry.size.width * fraction(limit) - 1)
          .padding(.top, -3)
      }
    }
  }

  private func fraction(_ value: Double) -> Double {
    let length = range.upperBound - range.lowerBound
    return length > 0 ? (value - range.lowerBound) / length : 0
  }

  var level: Level? {
    guard low != nil || high != nil else { return nil }
    let low = low ?? range.lowerBound
    let high = high ?? range.upperBound
    let optimum = optimum ?? (range.lowerBound + range.upperBound) / 2
    let part = value < low ? 0 : value > high ? 2 : 1
    let best = optimum < low ? 0 : optimum > high ? 2 : 1
    return switch abs(part - best) {
    case 0: .good
    case 1: .medium
    default: .bad
    }
  }

  enum Level { case good, medium, bad }

  private var color: CfColor.Token {
    switch level {
    case nil: \.accent
    case .good: \.success
    case .medium: \.warning
    case .bad: \.danger
    }
  }
}
