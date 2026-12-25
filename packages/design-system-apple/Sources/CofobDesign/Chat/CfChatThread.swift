import SwiftUI

/// The messages of a conversation:
///
/// ```swift
/// CfChatThread(messages, label: "Team") { message in
///   if let photo = photos[message.id] { PhotoView(photo) }
/// } actions: { message in
///   Button("Answer", systemImage: "arrowshape.turn.up.left") { answer(message) }
/// }
/// ```
///
/// It makes only the visible messages, so it can have thousands. It stays at the end while the reader is there.
/// Otherwise a button shows the number of new messages. Older messages at the start do not move the visible ones.
public struct CfChatThread<Content: View, Actions: View>: View {
  let messages: [CfChatMessage]
  let label: LocalizedStringResource
  let authors: CfChatAuthors
  let unreadFrom: String?
  let typing: [String]
  let maxHeight: Double?
  let selection: Binding<Set<String>>?
  let showing: Binding<String?>
  let hasFocusableMessages: Bool
  let labels: CfChatThreadLabels
  private var retry: ((CfChatMessage) -> Void)?
  private var loadOlder: (() -> Void)?
  private var loadNewer: (() -> Void)?
  private var jumpToEnd: () -> Void = {}
  let content: (CfChatMessage) -> Content
  let actions: (CfChatMessage) -> Actions

  @State private var position: ScrollPosition
  @State private var place: ChatPlace
  @State private var contentHeight = 0.0
  @State private var firstUnseen: String?
  @State private var marked: String?
  @FocusState private var focused: String?
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @Environment(\.locale) private var locale
  @Environment(\.calendar) private var calendar
  @Environment(\.timeZone) private var timeZone

  /// - Parameters:
  ///   - label: The name of the list for assistive apps, "Conversation" by default.
  ///   - unreadFrom: The first new message. A line is above it, and the thread opens there.
  ///   - typing: The names of the people who write now.
  ///   - maxHeight: Without it the thread fills its container, such as a `CfPanel`.
  ///   - selection: The selected messages. With it each message has a checkbox.
  ///   - showing: Set it to scroll to a message and to mark it for a moment. The thread sets it to nil.
  ///   - focusableMessages: The arrow keys move the focus from message to message.
  ///   - content: The parts below the text of a message, such as a `CfPoll`.
  ///   - actions: The buttons of the context menu of a message.
  public init(
    _ messages: [CfChatMessage], label: LocalizedStringResource? = nil, authors: CfChatAuthors = .all,
    unreadFrom: String? = nil, typing: [String] = [], maxHeight: Double? = 512,
    selection: Binding<Set<String>>? = nil, showing: Binding<String?> = .constant(nil),
    focusableMessages: Bool = false, labels: CfChatThreadLabels = CfChatThreadLabels(),
    @ViewBuilder content: @escaping (CfChatMessage) -> Content = { _ in EmptyView() },
    @ViewBuilder actions: @escaping (CfChatMessage) -> Actions = { _ in EmptyView() }
  ) {
    self.messages = messages
    self.label = label ?? LocalizedStringResource("Conversation", bundle: .cfModule)
    self.authors = authors
    self.unreadFrom = unreadFrom
    self.typing = typing
    self.maxHeight = maxHeight
    self.selection = selection
    self.showing = showing
    hasFocusableMessages = focusableMessages
    self.labels = labels
    self.content = content
    self.actions = actions
    _place = State(initialValue: ChatPlace(isAtEnd: unreadFrom == nil))
    // With the type of the ids, older messages at the start do not move the visible ones.
    _position = State(
      initialValue: unreadFrom.map { ScrollPosition(id: $0, anchor: .top) }
        ?? ScrollPosition(idType: String.self, edge: .bottom))
  }

  /// Adds a button to each message that was not sent.
  public func onRetry(_ action: @escaping (CfChatMessage) -> Void) -> CfChatThread {
    var thread = self
    thread.retry = action
    return thread
  }

  /// Runs near the first message. Add the older messages at the start. With nil there are no more.
  public func onLoadOlder(_ action: (() -> Void)?) -> CfChatThread {
    var thread = self
    thread.loadOlder = action
    return thread
  }

  /// Runs near the last message. Add the later messages at the end. With nil there are no more.
  public func onLoadNewer(_ action: (() -> Void)?) -> CfChatThread {
    var thread = self
    thread.loadNewer = action
    return thread
  }

  /// Runs before the button moves to the end. If the list has not all messages, show the last ones here.
  public func onJumpToEnd(_ action: @escaping () -> Void) -> CfChatThread {
    var thread = self
    thread.jumpToEnd = action
    return thread
  }

  public var body: some View {
    ScrollView {
      LazyVStack(spacing: 0) {
        ForEach(ChatRows(messages: messages, unreadFrom: unreadFrom, calendar: localCalendar)) { row in
          view(row)
        }
      }
      .scrollTargetLayout()
      .onGeometryChange(for: Double.self) {
        $0.size.height
      } action: {
        contentHeight = $0
      }
      if !typing.isEmpty {
        ChatTyping(text: labels.typing(typing))
          .frame(maxWidth: .infinity, alignment: .leading)
          .padding([.horizontal, .bottom], metrics.space4)
          .onGeometryChange(for: Double.self) {
            $0.size.height
          } action: {
            typingHeight = $0
          }
      }
    }
    .scrollPosition($position)
    .defaultScrollAnchor(unreadFrom == nil ? .bottom : nil, for: .initialOffset)
    .defaultScrollAnchor(place.isAtEnd ? .bottom : .top, for: .sizeChanges)
    .scrollBounceBehavior(.basedOnSize)
    .onScrollGeometryChange(for: ChatPlace.self, of: ChatPlace.init) { place = $1 }
    .cfArea(Text(label))
    .background { ChatCanvas() }
    .overlay(alignment: firstUnseen == nil ? .bottomTrailing : .bottom) { endButton.padding(metrics.space3) }
    .modifier(ChatFrame(height: height, cornerRadius: metrics.radius2xl))
    .onChange(of: messages.last?.id) { old, _ in receive(after: old) }
    .onChange(of: place.isAtEnd) { if place.isAtEnd { firstUnseen = nil } }
    .onChange(of: showing.wrappedValue, initial: true) { show(showing.wrappedValue) }
    .task(id: Edge(isNear: place.isNearStart, id: messages.first?.id)) {
      // The first layout is at the start for a moment.
      if place.isNearStart, (try? await Task.sleep(for: .milliseconds(100))) != nil { loadOlder?() }
    }
    .task(id: Edge(isNear: place.isNearEnd, id: messages.last?.id)) {
      if place.isNearEnd, (try? await Task.sleep(for: .milliseconds(100))) != nil { loadNewer?() }
    }
  }

  private struct Edge: Equatable {
    let isNear: Bool
    let id: String?
  }

  @State private var typingHeight = 0.0

  private var height: Double? {
    maxHeight.map { min($0, contentHeight == 0 ? $0 : contentHeight + (typing.isEmpty ? 0 : typingHeight)) }
  }

  private var localCalendar: Calendar {
    var calendar = calendar
    calendar.timeZone = timeZone
    return calendar
  }

  // MARK: Rows

  @ViewBuilder private func view(_ row: ChatRow) -> some View {
    let message = row.message
    VStack(spacing: metrics.space3) {
      if let day = row.day { ChatLine(text: Text(verbatim: text(of: day))).accessibilityAddTraits(.isHeader) }
      if row.isUnreadStart {
        ChatLine(text: Text(labels.newMessages), isUnread: true).accessibilityAddTraits(.isHeader)
      }
      if message.variant == .event {
        ChatLine(text: Text(message.text)).padding(.bottom, metrics.space2)
      } else if let selection {
        SelectableChatMessage(
          isOn: Binding {
            selection.wrappedValue.contains(message.id)
          } set: {
            if $0 {
              selection.wrappedValue.insert(message.id)
            } else {
              selection.wrappedValue.remove(message.id)
            }
          }, label: Text("\(Text(labels.select)): \(message.author)")
        ) { bubble(row) }
      } else {
        bubble(row)
      }
    }
    // Not around the stack, because a scroll to a row would skip it.
    .padding(.top, space(above: row))
    .padding(.bottom, row.isLast ? metrics.space4 : 0)
    .padding(.horizontal, metrics.space4)
  }

  private func space(above row: ChatRow) -> Double {
    if row.isFirst { return metrics.space4 }
    return !row.followsEvent && (row.isUnreadStart || row.startsGroup) ? metrics.space3 : metrics.space1
  }

  @ViewBuilder private func bubble(_ row: ChatRow) -> some View {
    let id = row.id
    let view = ChatMessageView(
      row: row, authors: authors, labels: labels, onRetry: retry, content: content(row.message)
    )
    .modifier(ChatActions(actions: actions(row.message)))
    .background {
      if marked == id {
        RoundedRectangle(cornerRadius: metrics.radiusLg).fill(.cf(\.accentSoft)).padding(-metrics.space1)
      }
    }
    if hasFocusableMessages {
      view
        .focusable()
        .focused($focused, equals: id)
        .focusEffectDisabled()
        .cfFocusRing(focused == id, cornerRadius: metrics.radiusLg)
        .onKeyPress(.upArrow) { moveFocus(from: id, by: -1) }
        .onKeyPress(.downArrow) { moveFocus(from: id, by: 1) }
    } else {
      view
    }
  }

  private func moveFocus(from id: String, by step: Int) -> KeyPress.Result {
    guard let index = messages.firstIndex(where: { $0.id == id }) else { return .ignored }
    var next = index + step
    while messages.indices.contains(next), messages[next].variant == .event { next += step }
    guard messages.indices.contains(next) else { return .handled }
    position.scrollTo(id: messages[next].id)
    focused = messages[next].id
    return .handled
  }

  private func text(of day: Date) -> String {
    if let text = labels.day(day) { return text }
    var style = Date.FormatStyle(date: .long, time: .omitted, locale: locale, calendar: calendar)
    style.timeZone = timeZone
    return day.formatted(style)
  }

  // MARK: Position

  /// New messages at the end.
  private func receive(after id: String?) {
    guard let id, let index = messages.lastIndex(where: { $0.id == id }), index + 1 < messages.count,
      loadNewer == nil
    else { return }
    let new = messages[(index + 1)...]
    if place.isAtEnd || new.contains(where: \.isOwn) {
      scrollToEnd()
    } else if firstUnseen == nil {
      firstUnseen = new.first?.id
    }
    for message in new where !message.isOwn {
      let text = String(message.text.characters)
      AccessibilityNotification.Announcement(message.variant == .event ? text : "\(message.author): \(text)")
        .post()
    }
  }

  private func scrollToEnd() {
    withAnimation(reduceMotion ? nil : .cfNormal) { position.scrollTo(edge: .bottom) }
  }

  private func show(_ id: String?) {
    guard let id else { return }
    withAnimation(reduceMotion ? nil : .cfNormal) { position.scrollTo(id: id, anchor: .center) }
    marked = id
    Task {
      showing.wrappedValue = nil
      try? await Task.sleep(for: .seconds(2))
      if marked == id { withAnimation(.cfNormal) { marked = nil } }
    }
  }

  @ViewBuilder private var endButton: some View {
    if let firstUnseen, let index = messages.lastIndex(where: { $0.id == firstUnseen }) {
      Button {
        withAnimation(reduceMotion ? nil : .cfNormal) { position.scrollTo(id: firstUnseen, anchor: .top) }
        self.firstUnseen = nil
      } label: {
        HStack(spacing: metrics.space2) {
          Text(labels.newMessages)
          CfBadge("\(messages.count - index)", tone: .accent)
        }
      }
      .buttonStyle(.cf(.secondary, size: .sm))
      .cfShadow(.md)
    } else if place.isFarFromEnd {
      Button {
        jumpToEnd()
        scrollToEnd()
      } label: {
        Label {
          Text(labels.latest)
        } icon: {
          Image(systemName: "arrow.down")
        }
      }
      .buttonStyle(.cfIcon(.secondary))
      .cfShadow(.md)
    }
  }
}

/// Where the visible part of a thread is.
struct ChatPlace: Equatable {
  var isAtEnd: Bool
  var isFarFromEnd = false
  var isNearStart = false
  var isNearEnd = false

  init(isAtEnd: Bool) { self.isAtEnd = isAtEnd }

  init(_ geometry: ScrollGeometry) {
    let height = geometry.containerSize.height
    let below = geometry.contentSize.height - geometry.visibleRect.maxY
    isAtEnd = below < 40
    isFarFromEnd = below > max(height, 200)
    isNearStart = geometry.visibleRect.minY < height
    isNearEnd = below < height
  }
}

private struct ChatFrame: ViewModifier {
  let height: Double?
  let cornerRadius: Double

  func body(content: Content) -> some View {
    if let height {
      content.frame(height: height).frame(maxWidth: 704).clipShape(.rect(cornerRadius: cornerRadius))
    } else {
      content.frame(maxHeight: .infinity).clipped()
    }
  }
}

/// A context menu, if there are actions.
private struct ChatActions<Actions: View>: ViewModifier {
  let actions: Actions

  func body(content: Content) -> some View {
    if Actions.self == EmptyView.self {
      content
    } else {
      content.contextMenu { actions }.accessibilityActions { actions }
    }
  }
}

/// The whole row changes the selection.
private struct SelectableChatMessage<Content: View>: View {
  @Binding var isOn: Bool
  let label: Text
  @ViewBuilder let content: Content

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    Button {
      isOn.toggle()
    } label: {
      HStack(spacing: metrics.space2) {
        Image(systemName: isOn ? "checkmark.circle.fill" : "circle")
          .cfFont(\.fontLg)
          .foregroundStyle(.cf(isOn ? \.accent : \.textMuted))
        content.allowsHitTesting(false)
      }
      .cfTarget()
      .background {
        if isOn {
          RoundedRectangle(cornerRadius: metrics.radiusLg).fill(.cf(\.accentSoft)).padding(-metrics.space1)
        }
      }
    }
    .buttonStyle(CfMediaButtonStyle(cornerRadius: metrics.radiusLg))
    .focusEffectDisabled()
    .accessibilityElement(children: .combine)
    .accessibilityAddTraits(isOn ? [.isToggle, .isSelected] : .isToggle)
    .accessibilityHint(label)
  }
}
