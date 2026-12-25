import SwiftUI

/// What a row needs from the messages around it.
struct ChatRow: Identifiable {
  let message: CfChatMessage
  /// The day above the message.
  let day: Date?
  let startsGroup: Bool
  let endsGroup: Bool
  let isUnreadStart: Bool
  let isFirst: Bool
  let isLast: Bool
  let followsEvent: Bool

  var id: String { message.id }
}

/// The rows of a thread. It reads only the messages around a visible row.
struct ChatRows: RandomAccessCollection {
  let messages: [CfChatMessage]
  let unreadFrom: String?
  let calendar: Calendar

  var startIndex: Int { 0 }
  var endIndex: Int { messages.count }

  subscript(index: Int) -> ChatRow {
    let message = messages[index]
    return ChatRow(
      message: message, day: startsDay(index) ? message.date : nil, startsGroup: startsGroup(index),
      endsGroup: startsGroup(index + 1), isUnreadStart: message.id == unreadFrom, isFirst: index == 0,
      isLast: index == messages.count - 1,
      followsEvent: index > 0 && messages[index - 1].variant == .event)
  }

  private func startsDay(_ index: Int) -> Bool {
    guard let date = messages[index].date else { return false }
    guard let previous = messages[..<index].last(where: { $0.date != nil })?.date else { return true }
    return !calendar.isDate(previous, inSameDayAs: date)
  }

  private func startsGroup(_ index: Int) -> Bool {
    guard index > 0, index < messages.count else { return true }
    let message = messages[index]
    let previous = messages[index - 1]
    return previous.variant == .event || message.variant == .event || previous.author != message.author
      || previous.isOwn != message.isOwn || startsDay(index)
  }
}
