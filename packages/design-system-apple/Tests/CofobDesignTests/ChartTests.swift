import Foundation
import SwiftUI
import Testing

@testable import CofobDesign

struct ChartTests {
  private func series(_ points: [(Double, Double?)], muted: Bool = false) -> CfLineChartSeries {
    CfLineChartSeries("A", points: points.map { CfLineChartPoint(x: $0.0, y: $0.1) }, muted: muted)
  }

  @Test func splitsALineAtGaps() {
    let parts = CfSparkline.parts(of: [0, 10, nil, 5, nil, .nan], min: nil, max: nil)
    #expect(
      parts == [[CGPoint(x: 0, y: 1), CGPoint(x: 0.2, y: 0)], [CGPoint(x: 0.6, y: 0.5)]])
  }

  @Test func drawsAFlatLineInTheMiddle() {
    #expect(CfSparkline.parts(of: [3, 3], min: nil, max: nil)[0].map(\.y) == [0.5, 0.5])
    #expect(CfSparkline.parts(of: [3], min: nil, max: nil)[0] == [CGPoint(x: 0.5, y: 0.5)])
    #expect(CfSparkline.parts(of: [], min: nil, max: nil).isEmpty)
  }

  @Test func keepsValuesInTheLimits() {
    #expect(CfSparkline.parts(of: [-5, 200], min: 0, max: 100)[0].map(\.y) == [1, 0])
  }

  @Test func summarizesPeriods() {
    let periods = ["Up", "Slow", "Up", "Down", "Up"].map { CfUptimePeriod("Day", status: $0) }
    #expect(CfUptimeBar.summary(of: periods) == "Up: 3, Slow: 1, Down: 1")
  }

  @Test(arguments: [(0.07, 0.1), (0.3, 0.5), (1, 1), (1.2, 2), (2.2, 2.5), (6, 10), (4100, 5000)])
  func roundsSteps(_ value: Double, _ step: Double) { #expect(value.cfNiceStep == step) }

  @Test func startsTheAxisAtZero() {
    let scale = CfLineChartData(series: [series([(0, 19), (1, 99)])]).yScale(parts: 5)
    #expect(scale.min == 0)
    #expect(scale.max == 100)
    #expect(scale.ticks == [0, 20, 40, 60, 80, 100])
    #expect(CfLineChartData(series: [series([(0, -4), (1, 5)])]).yScale(parts: 5).min == -4)
  }

  @Test func readsValuesBetweenPoints() {
    let line = series([(0, 10), (2, 20), (3, nil), (4, 30)])
    #expect(line.value(at: 1) == 15)
    #expect(line.value(at: 2) == 20)
    #expect(line.value(at: 2.5) == nil)
    #expect(line.value(at: 3.5) == nil)
    #expect(line.value(at: 5) == nil)
    #expect(line.value(at: -1) == nil)
  }

  @Test func findsThePlacesOfTheCursor() {
    let data = CfLineChartData(series: [series([(0, 1), (2, 1), (10, 1)]), series([(5, 1)], muted: true)])
    #expect(data.positions == [0, 2, 10])
    #expect(data.nearest(0.9) == 0)
    #expect(data.nearest(6.1) == 2)
    #expect(data.nearest(99) == 2)
    let steps = CfLineChartData(series: [series([(0, 1), (1, 1)])], step: 0.3)
    #expect(steps.positions == [0, 0.3, 0.6, 0.9, 1])
    #expect(CfLineChartData(series: []).positions.isEmpty)
  }

  @Test func keepsTicksAtPoints() {
    let weeks = CfLineChartData(series: [series((1...4).map { (Double($0), 1) })])
    #expect(weeks.numberTicks(limit: 20).first == [1, 2, 3, 4])
  }

  private func hours(_ start: String, _ hours: Double, zone: String) throws -> [[String]] {
    let first = try Date(start, strategy: .iso8601)
    let data = CfLineChartData(
      series: [
        CfLineChartSeries(
          "A",
          points: [
            CfLineChartPoint(x: first, y: 1),
            CfLineChartPoint(x: first.addingTimeInterval(hours * 3600), y: 1),
          ])
      ])
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = try #require(TimeZone(identifier: zone))
    let style = Date.ISO8601FormatStyle(timeZone: calendar.timeZone).month().day().time(
      includingFractionalSeconds: false)
    return data.timeTicks(limit: 8, calendar: calendar).map {
      $0.map { Date(timeIntervalSince1970: $0.time).formatted(style) }
    }
  }

  @Test func putsTimesAtRoundHours() throws {
    #expect(
      try hours("2026-12-03T01:20:00Z", 20, zone: "Europe/Berlin").first == [
        "12-03T03:00:00", "12-03T06:00:00", "12-03T09:00:00", "12-03T12:00:00", "12-03T15:00:00",
        "12-03T18:00:00", "12-03T21:00:00",
      ])
  }

  /// The clock goes back at 3:00 on 25 October.
  @Test func keepsRoundHoursAfterAChangeOfTheClock() throws {
    #expect(
      try hours("2026-10-24T22:00:00Z", 25, zone: "Europe/Berlin").first == [
        "10-25T00:00:00", "10-25T04:00:00", "10-25T08:00:00", "10-25T12:00:00", "10-25T16:00:00",
        "10-25T20:00:00", "10-26T00:00:00",
      ])
  }

  @Test func putsLongTimesAtMonths() throws {
    let ticks = try hours("2026-01-20T00:00:00Z", 24 * 200, zone: "UTC").first
    #expect(ticks == (2...8).map { "0\($0)-01T00:00:00" })
  }
}
