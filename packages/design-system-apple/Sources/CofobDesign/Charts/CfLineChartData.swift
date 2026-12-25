import Foundation

/// A value of `CfLineChartSeries`.
public struct CfLineChartPoint: Sendable {
  let x: Double
  let y: Double?

  /// - Parameter y: `nil` makes a gap.
  public init(x: Double, y: Double?) {
    self.x = x
    self.y = y.flatMap { $0.isFinite ? $0 : nil }
  }

  /// A point of a chart with `CfLineChartXType.time`.
  public init(x: Date, y: Double?) { self.init(x: x.timeIntervalSince1970, y: y) }
}

/// One line of `CfLineChart`.
public struct CfLineChartSeries: Sendable {
  let label: String
  let points: [CfLineChartPoint]
  let tone: CfTone?
  let area: Bool
  let muted: Bool

  /// - Parameters:
  ///   - points: From the smallest position to the largest.
  ///   - tone: Replaces the color that the order of the series gives.
  ///   - area: Fills the space between the line and zero.
  ///   - muted: A quiet line for comparison, without a value at the cursor.
  public init(
    _ label: String, points: [CfLineChartPoint], tone: CfTone? = nil, area: Bool = false, muted: Bool = false
  ) {
    self.label = label
    self.points = points
    self.tone = tone
    self.area = area
    self.muted = muted
  }

  /// The value between two points, or `nil` in a gap.
  func value(at x: Double) -> Double? {
    let next = points.partitioningIndex { $0.x >= x }
    guard next < points.count else { return nil }
    if points[next].x == x { return points[next].y }
    guard next > 0, let end = points[next].y, let start = points[next - 1].y else { return nil }
    let part = (x - points[next - 1].x) / (points[next].x - points[next - 1].x)
    return (start + part * (end - start)).cfClean
  }

  /// At most 200 values, which is enough to find the longest text.
  var sample: [Double?] {
    stride(from: 0, to: points.count, by: max(1, points.count / 200)).map { points[$0].y }
  }
}

public enum CfLineChartAxis: Sendable { case x, y }

/// A line behind the series, or a band if it has an end.
public struct CfLineChartReference: Sendable {
  let label: String
  let start: Double
  let end: Double?
  let axis: CfLineChartAxis

  public init(_ label: String, from: Double, to: Double? = nil, axis: CfLineChartAxis = .x) {
    self.label = label
    start = to.map { Swift.min(from, $0) } ?? from
    end = to.map { Swift.max(from, $0) }
    self.axis = axis
  }

  public init(_ label: String, from: Date, to: Date? = nil) {
    self.init(label, from: from.timeIntervalSince1970, to: to?.timeIntervalSince1970)
  }
}

public enum CfLineChartXType: Sendable {
  case number
  /// The positions are seconds of the Unix time. The texts follow the time zone of the environment.
  case time
}

public enum CfLineChartCursorMode: Sendable {
  /// The cursor goes away with the pointer or the finger.
  case hover
  /// The cursor stays at the last place.
  case press
}

/// The limits of a chart and the places of its cursor.
struct CfLineChartData {
  let series: [CfLineChartSeries]
  let references: [CfLineChartReference]
  let step: Double?
  let minX: Double
  let maxX: Double
  /// The series with a value at the cursor.
  let read: [Int]
  /// The places of the cursor.
  let positions: [Double]
  /// The place of each series in the colors. `nil` is a muted series.
  let slots: [Int?]

  private let fixedMinY: Double?
  private let fixedMaxY: Double?
  private let minY: Double
  private let maxY: Double

  init(
    series: [CfLineChartSeries], references: [CfLineChartReference] = [], minY: Double? = nil,
    maxY: Double? = nil, step: Double? = nil
  ) {
    self.series = series
    self.references = references
    self.step = step
    fixedMinY = minY
    fixedMaxY = maxY
    var slot = 0
    slots = series.map {
      if $0.muted { return nil }
      slot += 1
      return slot - 1
    }
    let xs = series.flatMap { $0.points.map(\.x) }
    let minX = xs.min() ?? 0
    let maxX = xs.max() ?? 0
    self.minX = minX
    self.maxX = maxX
    let ys =
      series.flatMap { $0.points.compactMap(\.y) }
      + references.filter { $0.axis == .y }.flatMap { [$0.start, $0.end ?? $0.start] }
    // The values start at zero, unless some are below it.
    let low = minY ?? min(0, ys.min() ?? 0)
    let high = maxY ?? max(low < 0 ? 0 : low, ys.max() ?? 0)
    self.minY = low
    self.maxY = high > low ? high : low + 1
    let loud = series.indices.filter { !series[$0].muted }
    let read = loud.isEmpty ? Array(series.indices) : loud
    self.read = read
    if xs.isEmpty {
      positions = []
    } else if let step, step > 0 {
      let count = Int(((maxX - minX) / step + 1e-9).rounded(.down))
      var steps = (0...count).map { min(maxX, (minX + Double($0) * step).cfClean) }
      if maxX - steps[count] > step * 1e-6 { steps.append(maxX) }
      positions = steps
    } else {
      positions = Set(read.flatMap { series[$0].points.map(\.x) }).sorted()
    }
  }

  func nearest(_ x: Double) -> Int {
    let next = positions.partitioningIndex { $0 >= x }
    if next == 0 { return 0 }
    if next == positions.count { return next - 1 }
    return positions[next] - x < x - positions[next - 1] ? next : next - 1
  }

  func index(atPart part: Double) -> Int { nearest(minX + part * (maxX - minX)) }

  struct Scale {
    let min: Double
    let max: Double
    let ticks: [Double]
  }

  /// The vertical axis with at most this number of parts. Its limits are round numbers.
  func yScale(parts: Int) -> Scale {
    let step = ((maxY - minY) / Double(Swift.min(6, Swift.max(1, parts)))).cfNiceStep
    let low = fixedMinY ?? ((minY / step + 1e-9).rounded(.down) * step).cfClean
    let high = fixedMaxY ?? ((maxY / step - 1e-9).rounded(.up) * step).cfClean
    return Scale(min: low, max: high, ticks: Self.multiples(from: low, to: high, step: step))
  }

  static func multiples(from start: Double, to end: Double, step: Double) -> [Double] {
    let first = Int((start / step - 1e-9).rounded(.up))
    let last = Int((end / step + 1e-9).rounded(.down))
    return first <= last ? (first...last).map { (Double($0) * step).cfClean } : []
  }

  /// Round positions with more and more space between them.
  func numberTicks(limit: Double) -> [[Double]] {
    let range = maxX - minX
    guard range > 0 else { return [[minX]] }
    // A tick between two points, such as week 1.5, has no meaning.
    let smallest = zip(positions, positions.dropFirst()).map { $1 - $0 }.min() ?? 0
    var step = max(range / limit, step == nil && positions.count > 2 ? smallest : 0).cfNiceStep
    var result: [[Double]] = []
    while step <= range {
      result.append(Self.multiples(from: minX, to: maxX, step: step))
      step = (step * 1.01).cfNiceStep
    }
    return result
  }

  struct TimeTick {
    let time: Double
    /// The smallest field that the text needs.
    let field: Calendar.Component
  }

  /// Round times with more and more space between them. They follow the clock of the time zone, also when it changes to
  /// summer time.
  func timeTicks(limit: Double, calendar: Calendar) -> [[TimeTick]] {
    let minute = 60.0
    let hour = 60 * minute
    let day = 24 * hour
    let steps: [(length: Double, component: Calendar.Component, count: Int)] =
      [1, 2, 5, 10, 15, 30].map { (Double($0) * minute, .minute, $0) }
      + [1, 2, 3, 4, 6, 12].map { (Double($0) * hour, .hour, $0) }
      + [1, 2, 7, 14].map { (Double($0) * day, .day, $0) }
      + [1, 2, 3, 6, 12, 24, 60, 120, 240, 600, 1200].map { (Double($0) * 30 * day, .month, $0) }
    let start = Date(timeIntervalSince1970: minX)
    let end = Date(timeIntervalSince1970: maxX)
    return steps.filter { (maxX - minX) / $0.length <= limit }.map { step in
      ticks(from: start, to: end, step: step.component, count: step.count, calendar: calendar).map { date in
        let parts = calendar.dateComponents([.month, .hour, .minute], from: date)
        let isMidnight = parts.hour == 0 && parts.minute == 0
        let field: Calendar.Component =
          switch step.component {
          case .month: parts.month == 1 ? .year : .month
          case .day: .day
          default: maxX - minX > day && isMidnight ? .day : .minute
          }
        return TimeTick(time: date.timeIntervalSince1970, field: field)
      }
    }
  }

  private func ticks(
    from start: Date, to end: Date, step: Calendar.Component, count: Int, calendar: Calendar
  ) -> [Date] {
    // The first round time before the start.
    let base: Date?
    switch step {
    case .month:
      let parts = calendar.dateComponents([.year, .month], from: start)
      let month = ((parts.year ?? 0) * 12 + (parts.month ?? 1) - 1) / count * count
      base = calendar.date(from: DateComponents(year: month / 12, month: month % 12 + 1))
    case .day where count % 7 == 0:
      // Weeks start on Monday.
      let day = calendar.startOfDay(for: start)
      base = calendar.date(
        byAdding: .day, value: -((calendar.component(.weekday, from: day) + 5) % 7), to: day)
    default: base = calendar.startOfDay(for: start)
    }
    guard var date = base else { return [] }
    var result: [Date] = []
    let origin = date
    var index = 0
    if step == .minute || step == .hour {
      // Skips the times before the start.
      let length = Double(count) * (step == .hour ? 3600 : 60)
      index = max(0, Int(start.timeIntervalSince(origin) / length) - 2 * Int((3600 / length).rounded(.up)))
      if index > 0 { index -= 1 }
    }
    while date <= end && result.count < 200 {
      if date >= start { result.append(date) }
      index += 1
      switch step {
      case .month, .day:
        guard let next = calendar.date(byAdding: step, value: index * count, to: origin) else {
          return result
        }
        date = next
      default:
        // The hours of a day with a change of the clock stay round.
        let minutes = index * count * (step == .hour ? 60 : 1)
        guard let day = calendar.date(byAdding: .day, value: minutes / 1440, to: origin),
          let next = calendar.date(
            bySettingHour: minutes % 1440 / 60, minute: minutes % 60, second: 0, of: day)
        else { return result }
        if next > date { date = next }
      }
    }
    return result
  }
}

extension Double {
  /// Removes the errors of binary rounding.
  var cfClean: Double {
    guard self != 0, isFinite else { return self }
    let power = pow(10, 11 - log10(abs(self)).rounded(.down))
    return power.isFinite ? (self * power).rounded() / power : self
  }

  /// The smallest of 1, 2, 2.5, 5, 10, and so on that is not less than the number.
  var cfNiceStep: Double {
    let power = pow(10, log10(self).rounded(.down))
    let factor = [1, 2, 2.5, 5].first { $0 * power >= self * (1 - 1e-9) } ?? 10
    return (factor * power).cfClean
  }
}

extension RandomAccessCollection where Index == Int {
  /// The first index for which the condition is true, in a list where it stays true after it.
  func partitioningIndex(where condition: (Element) -> Bool) -> Int {
    var low = startIndex
    var high = endIndex
    while low < high {
      let middle = (low + high) / 2
      if condition(self[middle]) { high = middle } else { low = middle + 1 }
    }
    return low
  }
}
