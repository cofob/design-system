import SwiftUI

public enum CfLogTone: String, Sendable, CaseIterable {
  case `default`, muted, warning, danger

  /// Common names of the level.
  init(level: String?) {
    switch level?.lowercased() {
    case "trace", "debug": self = .muted
    case "warn", "warning": self = .warning
    case "error", "fatal", "critical": self = .danger
    default: self = .default
    }
  }
}

public struct CfLogLine: Identifiable, Sendable, Hashable {
  public let id: Int
  let text: String
  let time: Date?
  let level: String?
  let tone: CfLogTone

  /// - Parameters:
  ///   - level: A word to show, such as `info`.
  ///   - tone: The default follows from the level: `debug`, `warn`, and `error`.
  public init(id: Int, _ text: String, time: Date? = nil, level: String? = nil, tone: CfLogTone? = nil) {
    self.id = id
    self.text = text
    self.time = time
    self.level = level
    self.tone = tone ?? CfLogTone(level: level)
  }
}

/// The output of a service or a build: `CfLog("Server log", lines: lines)`.
///
/// It shows the last lines and follows new ones while the person is at the end. Only the visible lines exist, so it can
/// have many thousands. The times have the time zone of the environment.
public struct CfLog: View {
  let label: LocalizedStringResource
  let lines: [CfLogLine]
  let query: String
  let announces: Bool
  let maxHeight: Double?

  @Environment(\.cfMetrics) private var metrics
  @State private var contentHeight = 0.0
  @State private var position = ScrollPosition(edge: .bottom)
  @State private var isAtEnd = true
  @State private var isScrolling = false
  @State private var viewport = CGRect.zero
  @FocusState private var isFocused: Bool

  /// - Parameters:
  ///   - label: The name of the log for assistive apps.
  ///   - query: Marks this text in the lines.
  ///   - announces: VoiceOver reads new lines. Use it if only a few lines arrive, such as the output of a command.
  ///   - maxHeight: Without a value the log fills its space and has no border, for a `CfPanel`.
  public init(
    _ label: LocalizedStringResource, lines: [CfLogLine], query: String = "", announces: Bool = false,
    maxHeight: Double? = 512
  ) {
    self.label = label
    self.lines = lines
    self.query = query
    self.announces = announces
    self.maxHeight = maxHeight
  }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: maxHeight == nil ? 0 : metrics.radiusLg)
    ScrollView {
      LazyVStack(alignment: .leading, spacing: 0) {
        ForEach(lines) { CfLogRow(line: $0, query: query) }
      }
      .padding(.vertical, metrics.space2)
      .textSelection(.enabled)
    }
    .scrollPosition($position)
    .defaultScrollAnchor(.bottom, for: .initialOffset)
    .onScrollGeometryChange(for: ScrollGeometry.self) {
      $0
    } action: { old, new in
      contentHeight = new.contentSize.height
      viewport = new.visibleRect
      // Only a move of the person leaves the end. Lazy lines change the size of the content during a move.
      if isScrolling || (old.contentSize == new.contentSize && old.containerSize == new.containerSize) {
        isAtEnd = new.visibleRect.maxY >= new.contentSize.height - 8
      } else if isAtEnd {
        position.scrollTo(edge: .bottom)
      }
    }
    .onScrollPhaseChange { _, phase in isScrolling = phase.isScrolling && phase != .animating }
    .onChange(of: lines.last?.id) { old, _ in
      if announces { announce(after: old) }
    }
    .frame(height: maxHeight.map { min($0, max(contentHeight, metrics.rowHeightMd)) })
    .background(.cf(\.surface), in: shape)
    .clipShape(shape)
    .overlay { if maxHeight != nil { shape.strokeBorder(.cf(\.border)).allowsHitTesting(false) } }
    .focusable(CfPlatform.hasPointer)
    .focused($isFocused)
    .focusEffectDisabled()
    .cfFocusRing(isFocused, cornerRadius: metrics.radiusLg)
    .onKeyPress(keys: [.upArrow, .downArrow, .pageUp, .pageDown, .home, .end], action: scroll)
    .accessibilityElement(children: .contain)
    .accessibilityLabel(Text(label))
  }

  private func scroll(_ press: KeyPress) -> KeyPress.Result {
    let line = metrics.rowHeightMd
    switch press.key {
    case .upArrow: position.scrollTo(y: max(0, viewport.minY - line))
    case .downArrow: position.scrollTo(y: viewport.minY + line)
    case .pageUp: position.scrollTo(y: max(0, viewport.minY - viewport.height + line))
    case .pageDown: position.scrollTo(y: viewport.minY + viewport.height - line)
    case .home: position.scrollTo(edge: .top)
    default: position.scrollTo(edge: .bottom)
    }
    return .handled
  }

  private func announce(after id: Int?) {
    let start = lines.lastIndex { $0.id == id }.map { $0 + 1 } ?? 0
    let text = lines[start...].suffix(5).map(\.text).joined(separator: "\n")
    if !text.isEmpty { AccessibilityNotification.Announcement(text).post() }
  }
}

private struct CfLogRow: View {
  let line: CfLogLine
  let query: String

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.locale) private var locale
  @Environment(\.timeZone) private var timeZone
  @Environment(\.cfPalette) private var palette

  var body: some View {
    text
      .cfMonoFont(\.fontSm)
      .foregroundStyle(.cf(line.tone == .muted ? \.textMuted : \.text))
      .modifier(CfTextMarks())
      .fixedSize(horizontal: false, vertical: true)
      .frame(maxWidth: .infinity, alignment: .leading)
      .padding(.horizontal, metrics.space3)
      .padding(.vertical, metrics.space0_5)
  }

  private var text: Text {
    let content = Text(line.text, highlighting: query)
    var parts = line.level == nil ? tinted(content) : content
    if let level = line.level {
      let padded = level.padding(toLength: max(5, level.count), withPad: " ", startingAt: 0)
      parts = Text("\(tinted(Text(verbatim: padded))) \(parts)")
    }
    if let time = line.time {
      let time = Text(verbatim: time.formatted(format)).foregroundStyle(Color(palette.textMuted))
      parts = Text("\(time) \(parts)")
    }
    return parts
  }

  private func tinted(_ text: Text) -> Text {
    switch line.tone {
    case .default, .muted: text
    case .warning: text.foregroundStyle(Color(palette.warning))
    case .danger: text.foregroundStyle(Color(palette.danger))
    }
  }

  private var format: Date.VerbatimFormatStyle {
    Date.VerbatimFormatStyle(
      format: """
        \(hour: .twoDigits(clock: .twentyFourHour, hourCycle: .zeroBased)):\(minute: .twoDigits):\
        \(second: .twoDigits)
        """, locale: locale, timeZone: timeZone, calendar: Calendar(identifier: .gregorian))
  }
}
