import SwiftUI

public struct CfBoardColumn<Item: Identifiable>: Identifiable {
  public let id: String
  public let label: String
  public var items: [Item]

  public init(_ label: String, id: String, items: [Item]) {
    self.label = label
    self.id = id
    self.items = items
  }
}

extension CfBoardColumn: Sendable where Item: Sendable {}

/// A card that goes to a place in a column: before the card `before`, or to the end.
public struct CfBoardMove<ID: Hashable>: Equatable {
  public let id: ID
  public let column: String
  public let before: ID?

  public init(id: ID, column: String, before: ID? = nil) {
    self.id = id
    self.column = column
    self.before = before
  }
}

extension CfBoardMove: Sendable where ID: Sendable {}

/// Returns the columns after a move. Use it in `onMove` of `CfBoard`.
public func cfMoveBoardItems<Item>(
  _ columns: [CfBoardColumn<Item>], _ move: CfBoardMove<Item.ID>
) -> [CfBoardColumn<Item>] {
  guard let moved = columns.lazy.flatMap(\.items).first(where: { $0.id == move.id }), move.before != move.id,
    columns.contains(where: { $0.id == move.column })
  else { return columns }
  return columns.map { column in
    var column = column
    column.items.removeAll { $0.id == move.id }
    if column.id == move.column {
      column.items.insert(
        moved, at: column.items.firstIndex { $0.id == move.before } ?? column.items.endIndex)
    }
    return column
  }
}

/// The texts of the buttons and the messages of `CfBoard`.
public struct CfBoardLabels {
  let move: (_ item: String) -> String
  let up: String
  let down: String
  let to: (_ column: String) -> String
  let moved: (_ item: String, _ column: String, _ position: Int, _ count: Int) -> String

  /// The default texts follow the language of the app.
  public init(
    move: ((_ item: String) -> String)? = nil, up: String? = nil, down: String? = nil,
    to: ((_ column: String) -> String)? = nil,
    moved: ((_ item: String, _ column: String, _ position: Int, _ count: Int) -> String)? = nil
  ) {
    self.move = move ?? { String(localized: "Move \($0)", bundle: .module) }
    self.up = up ?? String(localized: "Move up", bundle: .module)
    self.down = down ?? String(localized: "Move down", bundle: .module)
    self.to = to ?? { String(localized: "Move to \($0)", bundle: .module) }
    self.moved =
      moved ?? { String(localized: "\($0) moved to \($1), position \($2) of \($3)", bundle: .module) }
  }
}

enum CfBoardDirection { case up, down, previous, next }

extension Array {
  /// The move of a card by one place, or to the start of the next column.
  func move<Item>(_ id: Item.ID, _ direction: CfBoardDirection) -> CfBoardMove<Item.ID>?
  where Element == CfBoardColumn<Item> {
    guard let place = firstIndex(where: { $0.items.contains { $0.id == id } }),
      let index = self[place].items.firstIndex(where: { $0.id == id })
    else { return nil }
    let items = self[place].items
    switch direction {
    case .up:
      return index > 0 ? CfBoardMove(id: id, column: self[place].id, before: items[index - 1].id) : nil
    case .down:
      guard index < items.count - 1 else { return nil }
      return CfBoardMove(
        id: id, column: self[place].id, before: index + 2 < items.count ? items[index + 2].id : nil)
    case .previous, .next:
      let next = place + (direction == .next ? 1 : -1)
      return indices.contains(next) ? self[next].start(for: id) : nil
    }
  }
}

extension CfBoardColumn {
  /// The move of a card to the start of this column.
  func start(for id: Item.ID) -> CfBoardMove<Item.ID> {
    CfBoardMove(id: id, column: self.id, before: items.first?.id)
  }
}
