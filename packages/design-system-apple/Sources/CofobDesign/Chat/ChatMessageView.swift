import SwiftUI

/// The bubble with the avatar and the name.
struct ChatMessageView<Content: View>: View {
  let row: ChatRow
  let authors: CfChatAuthors
  let labels: CfChatThreadLabels
  let onRetry: ((CfChatMessage) -> Void)?
  let content: Content

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.horizontalSizeClass) private var width
  @Environment(\.locale) private var locale
  @Environment(\.calendar) private var calendar
  @Environment(\.timeZone) private var timeZone

  private var message: CfChatMessage { row.message }

  var body: some View {
    HStack(alignment: .bottom, spacing: metrics.space2) {
      if message.isOwn { Spacer(minLength: metrics.space8) }
      if showsAuthor && !message.isOwn { avatar }
      bubble.layoutPriority(1)
      if showsAuthor && message.isOwn { avatar }
      if !message.isOwn { Spacer(minLength: metrics.space8) }
    }
  }

  private var showsAuthor: Bool { authors == .all || authors == .others && !message.isOwn }

  /// The last message of a group has it. The other messages have an empty place.
  private var avatar: some View {
    let size = width == .compact ? CfControlSize.sm : .md
    return Group {
      if row.endsGroup {
        switch message.avatar {
        case .image(let image): CfAvatar(message.author, image: image, size: size)
        case .url(let url): CfAvatar(message.author, url: url, size: size)
        case nil: CfAvatar(message.author, size: size)
        }
      } else {
        Color.clear.frame(width: size == .sm ? metrics.space8 : metrics.space10, height: 1)
      }
    }
    .accessibilityHidden(true)
  }

  @ViewBuilder private var bubble: some View {
    if message.variant == .plain {
      parts
    } else {
      let large = metrics.radiusXl
      let small = metrics.radiusSm
      let shape = UnevenRoundedRectangle(
        topLeadingRadius: row.startsGroup ? large : small,
        bottomLeadingRadius: row.endsGroup && message.isOwn ? large : small,
        bottomTrailingRadius: row.endsGroup && !message.isOwn ? large : small,
        topTrailingRadius: row.startsGroup ? large : small)
      parts
        .padding(.horizontal, metrics.space4)
        .padding(.vertical, metrics.space2)
        .background { shape.fill(.cf(message.isOwn ? \.accentSoft : \.surfaceRaised)).cfShadow(.sm) }
        .cfMenuPreview(shape)
    }
  }

  private var parts: some View {
    ChatColumn(spacing: metrics.space1, maxWidth: 608) {
      if showsName {
        Text(verbatim: message.author).cfFont(\.fontSm, weight: .bold).foregroundStyle(.cf(\.accent))
      }
      if !message.text.characters.isEmpty { Text(message.text).cfText() }
      content
      meta
    }
    .cfArea(showsName ? nil : Text(verbatim: message.author))
  }

  private var showsName: Bool { showsAuthor && row.startsGroup }

  /// The time and the status in the corner.
  @ViewBuilder private var meta: some View {
    if message.isEdited || time != nil || message.status != nil {
      HStack(spacing: metrics.space2) {
        if message.isEdited { Text(labels.edited) }
        if let time { Text(verbatim: time) }
        if let status = message.status {
          Text(labels.status(status)).foregroundStyle(.cf(status == .failed ? \.danger : \.textMuted))
            .onChange(of: status) { _, status in
              guard status == .failed || status == .sending else { return }
              AccessibilityNotification.Announcement(String(localized: labels.status(status))).post()
            }
          if status == .failed, let onRetry {
            Button {
              onRetry(message)
            } label: {
              Text(labels.retry).underline().cfTarget()
            }
            .buttonStyle(.plain)
            .foregroundStyle(.cf(\.accent))
          }
        }
      }
      .cfFont(\.fontXs)
      .foregroundStyle(.cf(\.textMuted))
      .layoutValue(key: ChatIsMeta.self, value: true)
    }
  }

  private var time: String? {
    if let time = message.time { return time }
    var style = Date.FormatStyle(date: .omitted, time: .shortened, locale: locale, calendar: calendar)
    style.timeZone = timeZone
    return message.date?.formatted(style)
  }
}

private struct ChatIsMeta: LayoutValueKey { static let defaultValue = false }

/// The parts below each other in the width of the widest one. The time is at the end.
struct ChatColumn: Layout {
  let spacing: Double
  let maxWidth: Double

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let sizes = parts(subviews, width: min(proposal.width ?? maxWidth, maxWidth)).map(\.size)
    return CGSize(
      width: sizes.map(\.width).max() ?? 0,
      height: sizes.map(\.height).reduce(0, +) + spacing * Double(max(0, sizes.count - 1)))
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    var y = bounds.minY
    for (view, part) in zip(subviews, parts(subviews, width: bounds.width)) {
      let size = part.size
      let x = view[ChatIsMeta.self] ? bounds.maxX - size.width : bounds.minX
      view.place(at: CGPoint(x: x, y: y), proposal: part.proposal)
      y += size.height + spacing
    }
  }

  private func parts(_ subviews: Subviews, width: Double) -> [(size: CGSize, proposal: ProposedViewSize)] {
    subviews.map { view in
      // A part with space for its complete text gets no width, because the rounding of a width can add a line.
      let size = view.sizeThatFits(.unspecified)
      if size.width <= width + 0.5 { return (size, .unspecified) }
      let proposal = ProposedViewSize(width: width, height: nil)
      return (view.sizeThatFits(proposal), proposal)
    }
  }
}
