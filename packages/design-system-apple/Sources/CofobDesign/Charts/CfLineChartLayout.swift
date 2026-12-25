import CoreText
import SwiftUI

/// The texts of the axes and of the values.
struct CfLineChartFormats {
  let value: (Double) -> String
  let position: (Double) -> String
  let tick: (CfLineChartData.TimeTick) -> String
  let calendar: Calendar

  init(
    data: CfLineChartData, xType: CfLineChartXType, formatX: ((Double) -> String)?,
    formatY: ((Double) -> String)?, locale: Locale, timeZone: TimeZone
  ) {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = timeZone
    calendar.locale = locale
    self.calendar = calendar
    let style = Date.FormatStyle(locale: locale, calendar: calendar, timeZone: timeZone)
    func text(_ time: Double, _ style: Date.FormatStyle) -> String {
      Date(timeIntervalSince1970: time).formatted(style)
    }
    let number: (Double) -> String = { $0.cfClean.formatted(.number.locale(locale)) }
    let day = style.month(.abbreviated).day()
    let hour = Date.FormatStyle(
      date: .omitted, time: .shortened, locale: locale, calendar: calendar, timeZone: timeZone)
    value = formatY ?? number
    tick = { tick in
      switch tick.field {
      case .minute: text(tick.time, hour)
      case .day: text(tick.time, day)
      case .month: text(tick.time, style.month(.abbreviated))
      default: text(tick.time, style.year())
      }
    }
    if let formatX {
      position = formatX
    } else if xType == .number {
      position = number
    } else if !data.positions.isEmpty
      && data.positions.allSatisfy({ time in
        let date = Date(timeIntervalSince1970: time)
        return calendar.startOfDay(for: date) == date
      })
    {
      position = { text($0, day.year()) }
    } else {
      let date = data.maxX - data.minX > 300 * 86_400 ? day.year() : day
      position = { "\(text($0, date)), \(text($0, hour))" }
    }
  }
}

/// The places of all parts of a chart.
struct CfLineChartLayout {
  struct Label {
    let text: String
    let frame: CGRect
    var series = 0
  }

  struct Band {
    let area: CGRect
    let isBand: Bool
    let label: Label
  }

  let scale: CfLineChartData.Scale
  let plot: CGRect
  let height: Double
  let baseline: Double
  let yTicks: [Label]
  let xTicks: [Label]
  let references: [Band]
  let parts: [[[CGPoint]]]
  let lineLabels: [Label]

  private let minX: Double
  private let maxX: Double

  init(
    data: CfLineChartData, formats: CfLineChartFormats, xType: CfLineChartXType, showLineLabels: Bool,
    width: Double, plotHeight: Double, minAxisWidth: Double, axisGap: Double, font: CTFont
  ) {
    let row = CTFontGetAscent(font) + CTFontGetDescent(font) + CTFontGetLeading(font)
    func measure(_ text: String) -> Double {
      let line = CTLineCreateWithAttributedString(
        NSAttributedString(string: text, attributes: [.init(kCTFontAttributeName as String): font]))
      return CTLineGetTypographicBounds(line, nil, nil, nil).rounded(.up)
    }
    let letter = measure("0")
    let scale = data.yScale(parts: Int(plotHeight / (row * 2)))
    self.scale = scale
    minX = data.minX
    maxX = data.maxX

    let yTexts = scale.ticks.map { value in
      let text = formats.value(value)
      return (value, text, measure(text))
    }
    let left = max(minAxisWidth, (yTexts.map(\.2).max() ?? 0) + axisGap)
    let plotWidth = max(1, width - left)
    func partX(_ x: Double) -> Double {
      data.maxX > data.minX ? (x - data.minX) / (data.maxX - data.minX) : 0.5
    }

    // The names of the references on the horizontal axis are in rows above the plot.
    let shownX = data.minX...data.maxX
    let shownY = scale.min...scale.max
    let visible = data.references.filter { reference in
      let shown = reference.axis == .x ? shownX : shownY
      return !data.positions.isEmpty && reference.start <= shown.upperBound
        && (reference.end ?? reference.start) >= shown.lowerBound
    }
    var rowEnds: [Double] = []
    let rows = visible.map { reference -> (row: Int, x: Double)? in
      guard reference.axis == .x else { return nil }
      let textWidth = measure(reference.label)
      let start = left + partX(max(reference.start, data.minX)) * plotWidth
      let x = start + textWidth > width ? max(0, start - textWidth) : start
      let index = rowEnds.firstIndex { $0 <= x } ?? rowEnds.count
      if index == rowEnds.count { rowEnds.append(0) }
      rowEnds[index] = x + textWidth + letter
      return (index, x)
    }
    let top = Double(rowEnds.count) * row + row / 2
    let plot = CGRect(x: left, y: top, width: plotWidth, height: plotHeight)
    self.plot = plot
    height = plot.maxY + row * 1.5

    func toX(_ x: Double) -> Double { left + partX(x) * plotWidth }
    func toY(_ y: Double) -> Double { top + (scale.max - y) / (scale.max - scale.min) * plotHeight }
    baseline = toY(min(scale.max, max(scale.min, 0)))
    yTicks = yTexts.map { value, text, textWidth in
      Label(
        text: text,
        frame: CGRect(x: left - axisGap - textWidth, y: toY(value) - row / 2, width: textWidth, height: row))
    }
    parts = data.series.map { series in
      series.points.map { point in point.y.map { CGPoint(x: toX(point.x), y: toY($0)) } }.cfParts()
    }
    references = zip(visible, rows).map { reference, place in
      let textWidth = measure(reference.label)
      let end = reference.end ?? reference.start
      if let place {
        let start = toX(max(reference.start, data.minX))
        return Band(
          area: CGRect(x: start, y: top, width: toX(min(end, data.maxX)) - start, height: plotHeight),
          isBand: reference.end != nil,
          label: Label(
            text: reference.label,
            frame: CGRect(x: place.x, y: Double(place.row) * row, width: textWidth, height: row)))
      }
      let start = toY(min(end, scale.max))
      let y = start - top < plotHeight / 10 ? start : start - row
      return Band(
        area: CGRect(
          x: left, y: start, width: plotWidth, height: toY(max(reference.start, scale.min)) - start),
        isBand: reference.end != nil,
        label: Label(
          text: reference.label, frame: CGRect(x: width - textWidth, y: y, width: textWidth, height: row)))
    }

    // The largest set of round positions whose texts have space.
    var ticks: [Label] = []
    if !data.positions.isEmpty {
      let limit = plotWidth / (row * 3) + 1
      let candidates: [[(Double, String)]] =
        switch xType {
        case .time:
          data.timeTicks(limit: limit, calendar: formats.calendar).map {
            $0.map { ($0.time, formats.tick($0)) }
          }
        case .number: data.numberTicks(limit: limit).map { $0.map { ($0, formats.position($0)) } }
        }
      for candidate in candidates where !candidate.isEmpty {
        ticks = candidate.map { x, text in
          let textWidth = measure(text)
          let center = toX(x)
          // The first and the last text stay in the chart.
          let start =
            center - textWidth / 2 < 0
            ? center : center + textWidth / 2 > width ? center - textWidth : center - textWidth / 2
          return Label(
            text: text, frame: CGRect(x: start, y: plot.maxY + row / 2, width: textWidth, height: row))
        }
        if zip(ticks, ticks.dropFirst()).allSatisfy({ $0.frame.maxX + letter <= $1.frame.minX }) { break }
        ticks = Array(ticks.prefix(1))
      }
    }
    xTicks = ticks

    // The name is at the highest point of its line, but not at the edge.
    var names: [Label] = []
    if showLineLabels {
      let order =
        data.series.indices.filter { !data.series[$0].muted }
        + data.series.indices.filter { data.series[$0].muted }
      for index in order {
        let text = data.series[index].label
        let half = measure(text) / 2 + letter / 2
        let best = data.series[index].points
          .compactMap { point in
            point.y.flatMap { shownY.contains($0) ? CGPoint(x: toX(point.x), y: toY($0)) : nil }
          }
          .filter { $0.x - half >= left && $0.x + half <= width }
          .min { $0.y < $1.y }
        guard let best else { continue }
        let gap = row / 6
        let y = best.y - top < row ? best.y + gap : best.y - row - gap
        let frame = CGRect(x: best.x - half, y: y, width: 2 * half, height: row)
        if !names.contains(where: { $0.frame.intersects(frame) }) {
          names.append(Label(text: text, frame: frame, series: index))
        }
      }
    }
    lineLabels = names
  }

  func toX(_ x: Double) -> Double {
    plot.minX + (maxX > minX ? (x - minX) / (maxX - minX) : 0.5) * plot.width
  }

  func toY(_ y: Double) -> Double {
    plot.minY + (scale.max - y) / (scale.max - scale.min) * plot.height
  }
}
