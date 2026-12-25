import CofobDesign
import SwiftUI

struct LineChartPage: View {
  @Environment(\.locale) private var locale
  @State private var cursor: Double?
  @State private var travel = 1.4

  var body: some View {
    Examples {
      Example("Basic") {
        CfLineChart(
          "Water temperature",
          series: [
            CfLineChartSeries("Kettle", points: points([19, 31, 45, 58, 69, 79, 88, 95, 99], step: 5))
          ],
          xLabel: "Minutes")
      }
      Example("Time axis") {
        CfLineChart(
          "Temperature on 3 December",
          series: [CfLineChartSeries("Berlin", points: hours([-2, -3, -3, -4, -2, 1, 4, 5, 3, 1, 0, -1]))],
          xType: .time, formatY: { "\($0.formatted(.number.locale(locale))) °C" }
        )
        .environment(\.timeZone, TimeZone(identifier: "Europe/Berlin")!)
        .environment(\.locale, Locale(identifier: "en_GB"))
      }
      Example("Several series") {
        CfLineChart(
          "Visits by source",
          series: [
            CfLineChartSeries("Search", points: points([420, 460, 455, 510, 560, 540, 610, 650], from: 1)),
            CfLineChartSeries("Links", points: points([310, 300, 340, 330, 350, 390, 380, 400], from: 1)),
            CfLineChartSeries("Feed", points: points([120, 150, 140, 180, 170, 210, 220, 260], from: 1)),
            CfLineChartSeries("Newsletter", points: points([60, 40, 220, 70, 50, 240, 60, 45], from: 1)),
          ], xLabel: "Week")
      }
      Example("Area and tone") {
        CfLineChart(
          "Errors",
          series: [
            CfLineChartSeries(
              "Failed requests", points: hours([2, 1, 0, 0, 3, 8, 21, 34, 12, 5, 3, 2]), tone: .danger,
              area: true)
          ], xType: .time)
      }
      Example("References") {
        CfLineChart(
          "Response time",
          series: [
            CfLineChartSeries(
              "API", points: hours([182, 175, 170, 178, 240, 310, 420, 365, 290, 230, 205, 190]))
          ], xType: .time, formatY: { "\($0.formatted(.number.locale(locale))) ms" },
          references: [
            CfLineChartReference("Deployment", from: time(9.5)),
            CfLineChartReference("Maintenance", from: time(14), to: time(17)),
            CfLineChartReference("Limit 400 ms", from: 400, axis: .y),
          ])
      }
      Example("Names at the lines") {
        CfLineChart(
          "Altitude of the planets",
          series: [
            CfLineChartSeries(
              "Jupiter",
              points: hours([-12, 3, 18, 31, 42, 51, 56, 58, 56, 51, 42, 31, 18], from: 16, step: 1)),
            CfLineChartSeries(
              "Saturn",
              points: hours([28, 31, 32, 31, 28, 23, 16, 8, -1, -10, -18, -27, -34], from: 16, step: 1),
              muted: true),
            CfLineChartSeries(
              "Mars",
              points: hours([-44, -34, -23, -11, 1, 13, 24, 33, 40, 45, 46, 45, 40], from: 16, step: 1),
              muted: true),
          ], xType: .time, formatY: { "\($0.formatted(.number.locale(locale)))°" }, minY: 0, maxY: 80,
          references: [CfLineChartReference("Dark", from: time(18), to: time(28.5))], showLineLabels: true)
      }
      Example("Gaps") {
        CfLineChart(
          "Water level",
          series: [
            CfLineChartSeries("Bridge", points: hours([62, 64, 63, nil, nil, nil, 58, 57, 55, nil, 52, 51]))
          ], xType: .time, formatY: { "\($0.formatted(.number.locale(locale))) cm" }, minY: 40,
          emptyLabel: "No measurement")
      }
      Example("Shared cursor") {
        VStack(alignment: .leading, spacing: 16) {
          CfLineChart(
            "Requests by hour", series: [CfLineChartSeries("Requests", points: Self.requests, area: true)],
            xType: .time, cursor: $cursor, minAxisWidth: 48)
          CfLineChart(
            "Errors by hour", series: [CfLineChartSeries("Error rate", points: Self.errors, tone: .danger)],
            xType: .time,
            formatY: { $0.formatted(.percent.precision(.fractionLength(0...1)).locale(locale)) },
            cursor: $cursor, plotHeight: 80, minAxisWidth: 48)
        }
      }
      Example("Cursor by press") {
        VStack(alignment: .leading, spacing: 16) {
          CfLineChart(
            "Force of a switch",
            series: [
              CfLineChartSeries("Brown", points: Self.force(peak: 20, end: 3.8)),
              CfLineChartSeries("Red", points: Self.force(peak: 0, end: 3.7), muted: true),
              CfLineChartSeries("Blue", points: Self.force(peak: 32, end: 3.9), muted: true),
            ], xLabel: "Travel", yLabel: "Force", formatX: millimeters,
            formatY: { "\($0.rounded().formatted(.number.locale(locale))) gf" }, maxY: 100,
            references: [CfLineChartReference("Registers at 1.9 mm", from: 1.9)], step: 0.1,
            cursor: Binding {
              travel
            } set: {
              travel = $0 ?? 0
            }, cursorMode: .press, labelHidden: true)
          CfSlider("Travel", value: $travel, in: 0...4, step: 0.1, format: millimeters)
        }
      }
    }
  }

  private func millimeters(_ value: Double) -> String {
    "\(value.formatted(.number.precision(.fractionLength(1)).locale(locale))) mm"
  }

  private func points(_ values: [Double], from start: Double = 0, step: Double = 1) -> [CfLineChartPoint] {
    values.enumerated().map { CfLineChartPoint(x: start + Double($0.offset) * step, y: $0.element) }
  }

  private func hours(_ values: [Double?], from start: Double = 0, step: Double = 2) -> [CfLineChartPoint] {
    values.enumerated().map { CfLineChartPoint(x: time(start + Double($0.offset) * step), y: $0.element) }
  }

  private func time(_ hour: Double) -> Date { Self.day.addingTimeInterval(hour * 3600) }

  private static let day = try! Date("2026-12-03T00:00:00Z", strategy: .iso8601)

  private static func hour(_ index: Int) -> Date { day.addingTimeInterval(Double(index - 24) * 3600) }

  private static let requests = (0..<48).map { index in
    let part = 1 - cos(Double(index) * .pi / 12)
    let count = 800 + 1400 * part + Double(90 * (index % 5))
    return CfLineChartPoint(x: hour(index), y: count.rounded())
  }

  private static let errors = (0..<48).map { index in
    let count = index == 34 ? 9 : 1 + index % 4
    return CfLineChartPoint(x: hour(index), y: Double(count) / 1000)
  }

  private static func force(peak: Double, end: Double) -> [CfLineChartPoint] {
    (0...80).map { index in
      let x = Double(index) / 20
      let bump = peak * exp(-4 * (x - 1.4) * (x - 1.4))
      let stop = max(0, x - end) * 300
      return CfLineChartPoint(x: x, y: 30 + 15 * x + bump + stop)
    }
  }
}
