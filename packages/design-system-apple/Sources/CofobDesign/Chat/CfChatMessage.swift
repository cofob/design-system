import SwiftUI

public enum CfChatMessageStatus: String, Sendable, CaseIterable {
  case sending, sent, read, failed
}

public enum CfChatMessageVariant: String, Sendable, CaseIterable {
  case bubble
  /// No bubble, for a sticker or a photo.
  case plain
  /// A text in the center, such as "Ada joined the group".
  case event
}

/// A message of a `CfChatThread`.
public struct CfChatMessage: Identifiable, Sendable {
  public let id: String
  public let author: String
  public var text: AttributedString
  public let date: Date?
  public let time: String?
  public let isOwn: Bool
  public var status: CfChatMessageStatus?
  public let variant: CfChatMessageVariant
  public var isEdited: Bool
  public let avatar: CfPicture?

  /// - Parameters:
  ///   - id: A thread cannot have it two times.
  ///   - text: For links use `AttributedString(markdown:)`.
  ///   - date: For the time and the lines between the days.
  ///   - time: Another text for the time.
  ///   - isOwn: This person wrote it.
  ///   - isEdited: The text was changed after it was sent.
  public init(
    _ id: String, author: String, text: AttributedString = "", date: Date? = nil, time: String? = nil,
    isOwn: Bool = false, status: CfChatMessageStatus? = nil, variant: CfChatMessageVariant = .bubble,
    isEdited: Bool = false, avatar: CfPicture? = nil
  ) {
    self.id = id
    self.author = author
    self.text = text
    self.date = date
    self.time = time
    self.isOwn = isOwn
    self.status = status
    self.variant = variant
    self.isEdited = isEdited
    self.avatar = avatar
  }

  /// A message with a text that a person wrote. It shows Markdown marks as they are.
  public init(
    _ id: String, author: String, text: String, date: Date? = nil, time: String? = nil, isOwn: Bool = false,
    status: CfChatMessageStatus? = nil, variant: CfChatMessageVariant = .bubble, isEdited: Bool = false,
    avatar: CfPicture? = nil
  ) {
    self.init(
      id, author: author, text: AttributedString(text), date: date, time: time, isOwn: isOwn, status: status,
      variant: variant, isEdited: isEdited, avatar: avatar)
  }
}

/// The messages that show the name and the avatar. Assistive apps always get the name.
public enum CfChatAuthors: String, Sendable, CaseIterable {
  case all, others, none
}

/// The texts of a `CfChatThread`.
public struct CfChatThreadLabels: Sendable {
  let status: @Sendable (CfChatMessageStatus) -> LocalizedStringResource
  let retry: LocalizedStringResource
  let newMessages: LocalizedStringResource
  let latest: LocalizedStringResource
  let edited: LocalizedStringResource
  let select: LocalizedStringResource
  let day: @Sendable (Date) -> String?
  let typing: @Sendable ([String]) -> LocalizedStringResource

  /// - Parameter day: Another text for a day, such as "Today".
  public init(
    status: (@Sendable (CfChatMessageStatus) -> LocalizedStringResource)? = nil,
    retry: LocalizedStringResource? = nil, newMessages: LocalizedStringResource? = nil,
    latest: LocalizedStringResource? = nil, edited: LocalizedStringResource? = nil,
    select: LocalizedStringResource? = nil,
    day: @escaping @Sendable (Date) -> String? = { _ in nil },
    typing: (@Sendable ([String]) -> LocalizedStringResource)? = nil
  ) {
    self.day = day
    self.status = status ?? Self.status
    self.retry = retry ?? LocalizedStringResource("Send again", bundle: .cfModule)
    self.newMessages = newMessages ?? LocalizedStringResource("New messages", bundle: .cfModule)
    self.latest = latest ?? LocalizedStringResource("Latest messages", bundle: .cfModule)
    self.edited = edited ?? LocalizedStringResource("Edited", bundle: .cfModule)
    self.select = select ?? LocalizedStringResource("Select the message", bundle: .cfModule)
    self.typing = typing ?? Self.typing
  }

  private static let status: @Sendable (CfChatMessageStatus) -> LocalizedStringResource = {
    switch $0 {
    case .sending: LocalizedStringResource("Sending", bundle: .cfModule)
    case .sent: LocalizedStringResource("Sent", bundle: .cfModule)
    case .read: LocalizedStringResource("Read", bundle: .cfModule)
    case .failed: LocalizedStringResource("Not sent", bundle: .cfModule)
    }
  }

  private static let typing: @Sendable ([String]) -> LocalizedStringResource = { names in
    switch names.count {
    case 1: LocalizedStringResource("\(names[0]) is typing", bundle: .cfModule)
    case 2...3: LocalizedStringResource("\(names.formatted()) are typing", bundle: .cfModule)
    default: LocalizedStringResource("Several people are typing", bundle: .cfModule)
    }
  }
}
