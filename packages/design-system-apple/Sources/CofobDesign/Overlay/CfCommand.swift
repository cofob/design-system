import SwiftUI

/// An action or a page in a command palette.
public struct CfCommand: Identifiable {
  public let id: String
  public var title: String
  public var description: String?
  public var systemImage: String?
  /// Other words that find the command.
  public var keywords: [String]
  /// Only a text at the end of the row. It does not react to the keys: put the shortcut in the menu of the app too.
  public var shortcut: KeyboardShortcut?
  public var isDisabled: Bool
  /// Commands of a nested page. The command opens the page in place of its action.
  public var groups: [CfCommandGroup]
  public var action: @MainActor () -> Void

  /// - Parameter id: By default, the title.
  public init(
    _ title: String, id: String? = nil, description: String? = nil, systemImage: String? = nil,
    keywords: [String] = [], shortcut: KeyboardShortcut? = nil, isDisabled: Bool = false,
    groups: [CfCommandGroup] = [], action: @escaping @MainActor () -> Void = {}
  ) {
    self.id = id ?? title
    self.title = title
    self.description = description
    self.systemImage = systemImage
    self.keywords = keywords
    self.shortcut = shortcut
    self.isDisabled = isDisabled
    self.groups = groups
    self.action = action
  }

  /// Each word of the query is in the title, the description, or the keywords.
  func matches(_ query: String) -> Bool {
    let texts = [title, description ?? ""] + keywords
    return query.split(whereSeparator: \.isWhitespace).allSatisfy { word in
      texts.contains { $0.localizedStandardContains(word) }
    }
  }
}

public struct CfCommandGroup: Identifiable {
  public let id: String
  public var title: String
  public var commands: [CfCommand]

  public init(_ title: String, id: String? = nil, _ commands: [CfCommand]) {
    self.id = id ?? title
    self.title = title
    self.commands = commands
  }
}

extension [CfCommandGroup] {
  func filtered(_ query: String) -> [CfCommandGroup] {
    compactMap { group in
      var group = group
      group.commands = group.commands.filter { $0.matches(query) }
      return group.commands.isEmpty ? nil : group
    }
  }
}
