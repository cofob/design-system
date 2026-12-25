import SwiftUI

/// A small line without axes, for example in a table:
///
/// ```swift
/// CfSparkline("Requests: up from 12 to 48", values: [12, 18, 15, 22, 48])
/// ```
///
/// The label is only for assistive apps.
public struct CfSparkline: View {
  let label: LocalizedStringResource
  let values: [Double?]
  let lowest: Double?
  let highest: Double?
  let tone: CfTone
  let area: Bool

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - values: From the start to the end. `nil` makes a gap.
  ///   - min: The value at the bottom edge. The default is the smallest value.
  ///   - max: The value at the top edge. The default is the largest value.
  ///   - area: Fills the space below the line.
  public init(
    _ label: LocalizedStringResource, values: [Double?], min: Double? = nil, max: Double? = nil,
    tone: CfTone = .accent, area: Bool = false
  ) {
    self.label = label
    self.values = values
    self.lowest = min
    self.highest = max
    self.tone = tone
    self.area = area
  }

  public var body: some View {
    Canvas { context, size in
      let line = 2.0
      let parts = Self.parts(of: values, min: lowest, max: highest).map { part in
        part.map { CGPoint(x: $0.x * size.width, y: line + $0.y * (size.height - 2 * line)) }
      }
      if area {
        for part in parts where part.count > 1 {
          context.fill(.area(part, baseline: size.height), with: .style(.cf(tone.chart).opacity(0.16)))
        }
      }
      context.draw(parts, with: .cf(tone.chart), width: line)
    }
    .flipsForRightToLeftLayoutDirection(true)
    .frame(height: metrics.space8)
    .accessibilityElement()
    .accessibilityAddTraits(.isImage)
    .accessibilityLabel(Text(label))
  }

  /// The points of each part of the line between two gaps, from 0 to 1.
  nonisolated static func parts(of values: [Double?], min: Double?, max: Double?) -> [[CGPoint]] {
    let known = values.compactMap { $0 }.filter(\.isFinite)
    let low = min ?? known.min() ?? 0
    let high = max ?? known.max() ?? 0
    let points = values.enumerated().map { index, value -> CGPoint? in
      guard let value, value.isFinite else { return nil }
      let share = high > low ? Swift.min(1, Swift.max(0, (value - low) / (high - low))) : 0.5
      return CGPoint(x: values.count > 1 ? Double(index) / Double(values.count - 1) : 0.5, y: 1 - share)
    }
    return points.cfParts()
  }
}

extension CfTone {
  /// The color of a line or a bar.
  var chart: CfColor.Token { self == .neutral ? \.textSubtle : text }
}

extension Array {
  /// The parts of the list between the `nil`s.
  func cfParts<Value>() -> [[Value]] where Element == Value? {
    split { $0 == nil }.map { $0.compactMap(\.self) }
  }
}

extension Path {
  static func line(_ points: [CGPoint]) -> Path { Path { $0.addLines(points) } }

  static func area(_ points: [CGPoint], baseline: Double) -> Path {
    guard let first = points.first, let last = points.last else { return Path() }
    return Path {
      $0.addLines(points)
      $0.addLine(to: CGPoint(x: last.x, y: baseline))
      $0.addLine(to: CGPoint(x: first.x, y: baseline))
      $0.closeSubpath()
    }
  }

  static func dot(_ center: CGPoint, radius: Double) -> Path {
    Path(ellipseIn: CGRect(origin: center, size: .zero).insetBy(dx: -radius, dy: -radius))
  }
}

extension GraphicsContext {
  /// A line for each part, and a dot for a value without a neighbor.
  func draw(_ parts: [[CGPoint]], with color: CfColor, width: Double, dash: [CGFloat] = []) {
    for part in parts {
      if part.count == 1 {
        fill(.dot(part[0], radius: 2.5), with: .style(color))
      } else {
        stroke(
          .line(part), with: .style(color),
          style: StrokeStyle(
            lineWidth: width, lineCap: dash.isEmpty ? .round : .butt, lineJoin: .round, dash: dash))
      }
    }
  }
}
