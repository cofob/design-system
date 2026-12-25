import Accessibility
import SwiftUI

/// Lines of numbers along an axis:
///
/// ```swift
/// CfLineChart("Water temperature", series: [CfLineChartSeries("Kettle", points: points)], xLabel: "Minutes")
/// ```
///
/// The pointer, a finger, and the arrow keys move the cursor. An assistive app gets the values as an adjustable element
/// and as an audio graph. For a small line without axes use `CfSparkline`.
public struct CfLineChart: View {
  let label: LocalizedStringResource
  let data: CfLineChartData
  let xType: CfLineChartXType
  let xLabel: LocalizedStringResource?
  let yLabel: LocalizedStringResource?
  let formatX: ((Double) -> String)?
  let formatY: ((Double) -> String)?
  let showLineLabels: Bool
  let cursorMode: CfLineChartCursorMode
  let labelHidden: Bool
  let emptyLabel: LocalizedStringResource?
  let plotHeight: Double?
  let minAxisWidth: Double
  let cursor: Binding<Double?>?

  /// - Parameters:
  ///   - xLabel: The name of the horizontal axis. It is also before the position at the cursor.
  ///   - minY: The value at the bottom. The default is zero, or the smallest value below it.
  ///   - references: Lines and bands behind the series.
  ///   - step: The distance between two places of the cursor. The default is the points.
  ///   - showLineLabels: Shows the names at the lines, where there is space.
  ///   - cursor: The position of the cursor. Give the same binding to several charts to move them together.
  ///   - labelHidden: The label is only the name for assistive apps.
  ///   - emptyLabel: The text of a missing value.
  ///   - plotHeight: The height without the axes.
  ///   - minAxisWidth: The smallest width of the vertical axis, so charts below each other start at the same place.
  public init(
    _ label: LocalizedStringResource, series: [CfLineChartSeries], xType: CfLineChartXType = .number,
    xLabel: LocalizedStringResource? = nil, yLabel: LocalizedStringResource? = nil,
    formatX: ((Double) -> String)? = nil, formatY: ((Double) -> String)? = nil, minY: Double? = nil,
    maxY: Double? = nil, references: [CfLineChartReference] = [], step: Double? = nil,
    showLineLabels: Bool = false, cursor: Binding<Double?>? = nil,
    cursorMode: CfLineChartCursorMode = .hover, labelHidden: Bool = false,
    emptyLabel: LocalizedStringResource? = nil, plotHeight: Double? = nil, minAxisWidth: Double = 0
  ) {
    self.label = label
    data = CfLineChartData(series: series, references: references, minY: minY, maxY: maxY, step: step)
    self.xType = xType
    self.xLabel = xLabel
    self.yLabel = yLabel
    self.formatX = formatX
    self.formatY = formatY
    self.showLineLabels = showLineLabels
    self.cursor = cursor
    self.cursorMode = cursorMode
    self.labelHidden = labelHidden
    self.emptyLabel = emptyLabel
    self.plotHeight = plotHeight
    self.minAxisWidth = minAxisWidth
  }

  @Environment(\.self) private var environment
  @Environment(\.cfMetrics) private var metrics
  @State private var ownCursor: Double?

  public var body: some View {
    let formats = CfLineChartFormats(
      data: data, xType: xType, formatX: formatX, formatY: formatY, locale: environment.locale,
      timeZone: environment.timeZone)
    VStack(alignment: .leading, spacing: metrics.space2) {
      Group {
        if labelHidden {
          // Without a visible name, the position is in the line of the legend.
          HStack(alignment: .firstTextBaseline, spacing: metrics.space4) {
            legend(formats)
            Spacer(minLength: 0)
            positionText(formats)
          }
        } else {
          CfInline(gap: .md, justify: .between) {
            Text(label).cfFont(\.fontMd, weight: .semibold).foregroundStyle(.cf(\.textStrong))
            positionText(formats)
          }
          legend(formats)
        }
      }
      // The plot has these texts for assistive apps.
      .accessibilityHidden(true)
      VStack(alignment: .leading, spacing: 0) {
        if let yLabel { Text(yLabel).accessibilityHidden(true) }
        plot(formats)
        if let xLabel {
          Text(xLabel).frame(maxWidth: .infinity, alignment: .trailing).accessibilityHidden(true)
        }
      }
      .cfFont(\.fontXs)
      // The axis goes from left to right in all languages.
      .environment(\.layoutDirection, .leftToRight)
    }
    .cfFont(\.fontSm)
    .monospacedDigit()
    .foregroundStyle(.cf(\.textMuted))
  }

  // MARK: Cursor

  /// The cursor, if it is in the chart.
  private var shownCursor: Double? {
    guard let x = cursor?.wrappedValue ?? ownCursor, !data.positions.isEmpty, x >= data.minX, x <= data.maxX
    else { return nil }
    return x
  }

  /// Without a cursor the texts are for the last position.
  private var position: Double? { shownCursor ?? data.positions.last }

  private func move(_ index: Int?) {
    let x = index.map { data.positions[$0] }
    if let cursor { cursor.wrappedValue = x } else { ownCursor = x }
  }

  // MARK: Texts

  private func positionText(_ formats: CfLineChartFormats) -> Text {
    guard let position else { return Text(verbatim: "") }
    let text = Text(verbatim: formats.position(position))
    return xLabel.map { Text("\(Text($0)) \(text)") } ?? text
  }

  private func text(_ value: Double?, _ formats: CfLineChartFormats) -> String {
    if let value { return formats.value(value) }
    return emptyLabel.map { String(localized: $0) } ?? String(localized: "No data", bundle: .module)
  }

  @ViewBuilder private func legend(_ formats: CfLineChartFormats) -> some View {
    if let position {
      CfInline(gap: .md) {
        ForEach(data.read, id: \.self) { index in
          let series = data.series[index]
          HStack(spacing: metrics.space2) {
            Canvas { context, size in
              let y = size.height / 2
              context.draw(
                [[CGPoint(x: 1, y: y), CGPoint(x: size.width - 1, y: y)]], with: .cf(color(index)), width: 2,
                dash: dash(index))
            }
            .frame(width: 24, height: 8)
            Text(verbatim: series.label)
            // The width of the longest value, so the legend does not move.
            Text(verbatim: series.sample.map { text($0, formats) }.max { $0.count < $1.count } ?? "")
              .hidden()
              .overlay(alignment: .leading) {
                Text(verbatim: text(series.value(at: position), formats)).fixedSize()
              }
              .cfFont(\.fontSm, weight: .semibold)
              .foregroundStyle(.cf(\.textStrong))
          }
        }
      }
    }
  }

  // MARK: Plot

  /// With the space around the dot.
  private static var dotRadius: Double { 6 }

  private func color(_ index: Int) -> CfColor.Token {
    if let tone = data.series[index].tone { return tone.chart }
    guard let slot = data.slots[index] else { return \.textSubtle }
    return [\.accent, \.series2, \.series3, \.series4][slot % 4]
  }

  /// The color is not the only sign. The series from 5 to 8 repeat the colors with another dash.
  private func dash(_ index: Int) -> [CGFloat] {
    switch data.slots[index].map({ $0 % 8 }) {
    case 1, 6: [7, 3]
    case 2, 4: [2, 3]
    case 3, 5: [9, 3, 2, 3]
    default: []
    }
  }

  private func layout(width: Double, formats: CfLineChartFormats) -> CfLineChartLayout {
    let font = Font.cf(\.fontXs, weight: .normal, in: environment).monospacedDigit()
    return CfLineChartLayout(
      data: data, formats: formats, xType: xType, showLineLabels: showLineLabels, width: width,
      plotHeight: plotHeight ?? 8 * metrics.space8, minAxisWidth: minAxisWidth,
      axisGap: metrics.space2, font: font.resolve(in: environment.fontResolutionContext).ctFont)
  }

  private func plot(_ formats: CfLineChartFormats) -> some View {
    CfChartFrame { width in layout(width: width, formats: formats).height }.callAsFunction {
      GeometryReader { geometry in
        let chart = layout(width: geometry.size.width, formats: formats)
        Canvas { context, _ in
          var context = context
          context.translateBy(x: Self.dotRadius, y: Self.dotRadius)
          draw(chart, in: context)
        }
        // A dot can be at the edge of the chart.
        .padding(-Self.dotRadius)
        .accessibilityHidden(true)
        if let position {
          Color.clear
            .modifier(
              CfChartCursor(
                label: Text(label), value: spokenValue(position, formats),
                descriptor: CfChartDescriptor(
                  title: String(localized: label), data: data, formats: formats,
                  xLabel: xLabel.map { String(localized: $0) } ?? "",
                  yLabel: yLabel.map { String(localized: $0) } ?? ""),
                index: data.nearest(position), count: data.positions.count,
                isTemporary: cursorMode == .hover, move: move, place: data.index(atPart:))
            )
            .frame(width: chart.plot.width, height: chart.plot.height)
            .offset(x: chart.plot.minX, y: chart.plot.minY)
        } else {
          Text(verbatim: text(nil, formats))
            .frame(width: chart.plot.width, height: chart.plot.height)
            .offset(x: chart.plot.minX, y: chart.plot.minY)
            .accessibilityLabel(Text("\(Text(label)): \(text(nil, formats))"))
        }
      }
    }
  }

  private func spokenValue(_ position: Double, _ formats: CfLineChartFormats) -> Text {
    let values = data.read.map { index in
      "\(data.series[index].label) \(text(data.series[index].value(at: position), formats))"
    }
    return Text("\(positionText(formats)): \(values.joined(separator: ", "))")
  }

  private func draw(_ chart: CfLineChartLayout, in context: GraphicsContext) {
    let plot = chart.plot
    for (tick, value) in zip(chart.yTicks, chart.scale.ticks) {
      let y = chart.toY(value)
      context.stroke(
        .line([CGPoint(x: plot.minX, y: y), CGPoint(x: plot.maxX, y: y)]), with: .style(.cf(\.border)),
        lineWidth: 1)
      draw(tick, in: context)
    }
    for tick in chart.xTicks { draw(tick, in: context) }
    for reference in chart.references {
      let area = reference.area
      if reference.isBand {
        context.fill(Path(area), with: .style(.cf(\.textSubtle).opacity(0.12)))
      } else {
        context.stroke(
          .line([area.origin, CGPoint(x: area.maxX, y: area.maxY)]), with: .style(.cf(\.textSubtle)),
          style: StrokeStyle(lineWidth: 1.5, dash: [4, 3]))
      }
    }
    // The quiet lines are behind the others.
    let indices = data.series.indices
    for index in indices.filter({ data.series[$0].muted }) + indices.filter({ !data.series[$0].muted }) {
      let color = color(index)
      if data.series[index].area {
        var inside = context
        inside.clip(to: Path(plot))
        for part in chart.parts[index] where part.count > 1 {
          inside.fill(.area(part, baseline: chart.baseline), with: .style(.cf(color).opacity(0.12)))
        }
      }
      var inside = context
      inside.clip(to: Path(plot.insetBy(dx: -1, dy: -1)))
      inside.draw(
        chart.parts[index], with: .cf(color), width: data.series[index].muted ? 1 : 2, dash: dash(index))
    }
    var above = context
    above.addFilter(.shadow(color: Color(environment.cfPalette.canvas), radius: 2))
    above.addFilter(.shadow(color: Color(environment.cfPalette.canvas), radius: 2))
    for name in chart.lineLabels {
      draw(name, in: above, color: data.series[name.series].muted ? \.textMuted : \.textStrong)
    }
    for reference in chart.references { draw(reference.label, in: above, color: \.text) }
    guard let position else { return }
    let x = chart.toX(position)
    if shownCursor != nil {
      context.stroke(
        .line([CGPoint(x: x, y: plot.minY), CGPoint(x: x, y: plot.maxY)]), with: .style(.cf(\.textStrong)),
        lineWidth: 1)
    }
    for index in data.read {
      guard let value = data.series[index].value(at: position), value >= chart.scale.min,
        value <= chart.scale.max
      else { continue }
      let center = CGPoint(x: x, y: chart.toY(value))
      context.fill(.dot(center, radius: Self.dotRadius), with: .style(.cf(\.canvas)))
      context.fill(.dot(center, radius: 4), with: .style(.cf(color(index))))
    }
  }

  private func draw(
    _ label: CfLineChartLayout.Label, in context: GraphicsContext, color: CfColor.Token = \.textMuted
  ) {
    let text = Text(verbatim: label.text)
      .font(Font.cf(\.fontXs, weight: .normal, in: environment).monospacedDigit())
      .foregroundStyle(.cf(color))
    context.draw(text, at: CGPoint(x: label.frame.midX, y: label.frame.midY))
  }
}

/// Takes the width that it gets, and the height that the chart needs for this width.
private struct CfChartFrame: Layout {
  /// It only computes with values, so it can run everywhere.
  nonisolated(unsafe) let height: (Double) -> Double

  init(_ height: @escaping (Double) -> Double) { self.height = height }

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let width = proposal.replacingUnspecifiedDimensions(by: CGSize(width: 320, height: 0)).width
    let bounded = width.isFinite ? width : 320
    return CGSize(width: bounded, height: height(bounded))
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    for view in subviews { view.place(at: bounds.origin, proposal: ProposedViewSize(bounds.size)) }
  }
}

/// The values for the audio graph of VoiceOver.
struct CfChartDescriptor: AXChartDescriptorRepresentable {
  let title: String
  let data: CfLineChartData
  let formats: CfLineChartFormats
  let xLabel: String
  let yLabel: String

  func makeChartDescriptor() -> AXChartDescriptor {
    let scale = data.yScale(parts: 6)
    return AXChartDescriptor(
      title: title, summary: nil,
      xAxis: AXNumericDataAxisDescriptor(
        title: xLabel, range: data.minX...data.maxX, gridlinePositions: [],
        valueDescriptionProvider: formats.position),
      yAxis: AXNumericDataAxisDescriptor(
        title: yLabel, range: scale.min...scale.max, gridlinePositions: scale.ticks,
        valueDescriptionProvider: formats.value),
      series: data.series.map { series in
        AXDataSeriesDescriptor(
          name: series.label, isContinuous: true,
          dataPoints: series.points.compactMap { point in
            point.y.map { AXDataPoint(x: point.x, y: $0) }
          })
      })
  }
}
