import SwiftUI

/// Events in their order:
///
/// ```swift
/// CfTimeline("Deployment") {
///   CfTimelineItem("Build started", time: Text(start, style: .time))
///   CfTimelineItem("Deployed", time: Text(end, style: .time), tone: .success) { Text("The new version is live.") }
/// }
/// ```
public struct CfTimeline<Content: View>: View {
  let label: LocalizedStringResource?
  let content: Content

  /// - Parameter label: The name of the list for assistive apps.
  public init(_ label: LocalizedStringResource? = nil, @ViewBuilder content: () -> Content) {
    self.label = label
    self.content = content()
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Group(subviews: content) { items in
        ForEach(items) { $0.environment(\.cfIsLastEvent, $0.id == items.last?.id) }
      }
    }
    .cfArea(label.map { Text($0) })
  }
}

extension EnvironmentValues {
  @Entry fileprivate var cfIsLastEvent = true
}

/// An event of a `CfTimeline`.
public struct CfTimelineItem<Content: View>: View {
  let title: LocalizedStringResource
  let time: Text?
  let tone: CfTone
  let toneLabel: LocalizedStringResource?
  let marker: Marker
  let content: Content

  enum Marker {
    case tone
    case symbol(String)
    case text(LocalizedStringResource)
  }

  /// - Parameters:
  ///   - systemImage: A symbol in place of the one of the tone.
  ///   - marker: A short text in the circle, such as a number.
  ///   - toneLabel: The meaning of the color for assistive apps.
  public init(
    _ title: LocalizedStringResource, time: Text? = nil, tone: CfTone = .neutral, systemImage: String? = nil,
    marker: LocalizedStringResource? = nil, toneLabel: LocalizedStringResource? = nil,
    @ViewBuilder content: () -> Content = { EmptyView() }
  ) {
    self.title = title
    self.time = time
    self.tone = tone
    self.toneLabel = toneLabel
    self.marker = marker.map(Marker.text) ?? systemImage.map(Marker.symbol) ?? .tone
    self.content = content()
  }

  public var body: some View {
    // A view reads the environment of its place in the list only inside a container.
    ZStack { CfEvent(item: self) }
  }
}

private struct CfEvent<Content: View>: View {
  let item: CfTimelineItem<Content>

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfIsLastEvent) private var isLast
  @ScaledMetric(relativeTo: .body) private var textScale = 1

  var body: some View {
    let size = metrics.space6 * min(textScale, 1.8)
    HStack(alignment: .top, spacing: metrics.space3) {
      VStack(spacing: metrics.space1) {
        circle.frame(width: size, height: size)
        if !isLast {
          Rectangle().fill(.cf(\.borderStrong)).frame(width: 1).frame(maxHeight: .infinity)
            .padding(.bottom, metrics.space1)
        }
      }
      .accessibilityHidden(true)
      VStack(alignment: .leading, spacing: metrics.space1) {
        VStack(alignment: .leading, spacing: 0) {
          item.time?.cfFont(\.fontSm).monospacedDigit().foregroundStyle(.cf(\.textMuted))
          Text(item.title).cfFont(\.fontMd, weight: .semibold).foregroundStyle(.cf(\.textStrong))
        }
        // Centers the first line on the marker.
        .frame(minHeight: size)
        .accessibilityElement(children: .combine)
        .accessibilityValue(spokenTone ?? Text(verbatim: ""))
        item.content.foregroundStyle(.cf(\.textMuted)).tint(CfColor(token: \.accent))
      }
      // Without it a long text can lose its last line.
      .fixedSize(horizontal: false, vertical: true)
      .frame(maxWidth: .infinity, alignment: .leading)
      .padding(.bottom, isLast ? 0 : metrics.space6)
    }
    .fixedSize(horizontal: false, vertical: true)
    .accessibilityElement(children: .contain)
  }

  @ViewBuilder private var circle: some View {
    switch item.marker {
    case .symbol(let name): face { Image(systemName: name) }
    case .text(let text): face { Text(text) }
    case .tone:
      switch item.tone {
      case .neutral: Circle().fill(.cf(\.textSubtle)).padding(metrics.space6 * 0.3)
      case .accent: Circle().fill(.cf(\.accent)).padding(metrics.space6 * 0.3)
      case .info: face { Image(systemName: "info") }
      case .success: face { Image(systemName: "checkmark") }
      case .warning: face { Image(systemName: "exclamationmark") }
      case .danger: face { Image(systemName: "xmark") }
      }
    }
  }

  private func face(@ViewBuilder _ content: () -> some View) -> some View {
    content()
      .cfFont(\.fontXs, weight: .bold)
      .imageScale(.medium)
      .minimumScaleFactor(0.5)
      .foregroundStyle(.cf(item.tone.softText))
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      .background(.cf(item.tone == .neutral ? \.surfaceRaised : item.tone.surface), in: .circle)
      .overlay { Circle().strokeBorder(.cf(item.tone == .neutral ? \.borderStrong : item.tone.border)) }
  }

  private var spokenTone: Text? {
    if let toneLabel = item.toneLabel { return Text(toneLabel) }
    return switch item.tone {
    case .neutral, .accent: nil
    case .info: Text("Information", bundle: .module)
    case .success: Text("Success", bundle: .module)
    case .warning: Text("Warning", bundle: .module)
    case .danger: Text("Error", bundle: .module)
    }
  }
}
