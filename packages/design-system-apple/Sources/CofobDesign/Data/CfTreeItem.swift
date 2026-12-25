import SwiftUI

/// An item of a `CfTree` with its children.
public struct CfTreeItem<ID: Hashable & Sendable>: Identifiable {
  public let id: ID
  public var title: String
  public var systemImage: String?
  /// Quieter text, for example for a hidden layer. It changes only the look.
  public var isMuted: Bool
  /// A person cannot select or move the item.
  public var isDisabled: Bool
  /// Small buttons at the end of the row. They are also in the actions of the row for assistive apps.
  public var actions: [CfTreeAction]
  public var children: [CfTreeItem]

  public init(
    _ title: String, id: ID, systemImage: String? = nil, isMuted: Bool = false, isDisabled: Bool = false,
    actions: [CfTreeAction] = [], children: [CfTreeItem] = []
  ) {
    self.id = id
    self.title = title
    self.systemImage = systemImage
    self.isMuted = isMuted
    self.isDisabled = isDisabled
    self.actions = actions
    self.children = children
  }
}

/// A small button in a row of a `CfTree`.
public struct CfTreeAction {
  let title: LocalizedStringResource
  let systemImage: String
  let isActive: Bool
  let action: @MainActor () -> Void

  /// - Parameter isActive: The button is always visible, not only below the pointer.
  public init(
    _ title: LocalizedStringResource, systemImage: String, isActive: Bool = false,
    action: @escaping @MainActor () -> Void
  ) {
    self.title = title
    self.systemImage = systemImage
    self.isActive = isActive
    self.action = action
  }
}

/// A new place for items of a `CfTree`.
public struct CfTreeMove<ID: Hashable & Sendable>: Equatable, Sendable {
  public enum Place: Sendable { case before, inside, after }

  /// One step for a menu, buttons, or the keyboard. `inside` moves into the item above, `out` behind the parent.
  public enum Direction: Sendable, CaseIterable { case up, down, inside, out }

  public var ids: [ID]
  public var target: ID
  public var place: Place

  public init(ids: [ID], target: ID, place: Place) {
    self.ids = ids
    self.target = target
    self.place = place
  }
}

extension Array {
  /// The items after a move. They stay as they are if the target is one of the moved items or below it.
  public func moved<ID>(_ move: CfTreeMove<ID>) -> [CfTreeItem<ID>] where Element == CfTreeItem<ID> {
    let ids = Set(move.ids)
    var moved: [Element] = []
    func take(_ items: [Element]) -> [Element] {
      items.compactMap { item in
        if ids.contains(item.id) {
          moved.append(item)
          return nil
        }
        var item = item
        item.children = take(item.children)
        return item
      }
    }
    var isPlaced = false
    func put(_ items: [Element]) -> [Element] {
      items.flatMap { item in
        var item = item
        guard item.id == move.target else {
          item.children = put(item.children)
          return [item]
        }
        isPlaced = true
        switch move.place {
        case .before: return moved + [item]
        case .after: return [item] + moved
        case .inside:
          item.children += moved
          return [item]
        }
      }
    }
    let result = put(take(self))
    return isPlaced ? result : self
  }

  /// The move of items by one step, or nil at the end of the way.
  public func treeMove<ID>(_ ids: Set<ID>, _ direction: CfTreeMove<ID>.Direction) -> CfTreeMove<ID>?
  where Element == CfTreeItem<ID> {
    let moved = topItems(ids)
    guard let first = moved.first, let last = moved.last else { return nil }
    let path = path(to: direction == .down ? last : first)
    let parent = path.dropLast().last
    let siblings = parent?.children ?? self
    guard let index = siblings.firstIndex(where: { $0.id == path.last?.id }) else { return nil }
    let previous = siblings[..<index].last { !ids.contains($0.id) }?.id
    let next = siblings[(index + 1)...].first { !ids.contains($0.id) }?.id
    let target =
      switch direction {
      case .up, .inside: previous
      case .down: next
      case .out: parent?.id
      }
    let place: CfTreeMove<ID>.Place =
      switch direction {
      case .up: .before
      case .inside: .inside
      case .down, .out: .after
      }
    return target.map { CfTreeMove(ids: moved, target: $0, place: place) }
  }

  /// The items from the root to the item, or an empty list.
  func path<ID>(to id: ID) -> [Element] where Element == CfTreeItem<ID> {
    for item in self {
      if item.id == id { return [item] }
      let path = item.children.path(to: id)
      if !path.isEmpty { return [item] + path }
    }
    return []
  }

  /// The IDs in the order of the tree, without the items below another one of them.
  func topItems<ID>(_ ids: Set<ID>) -> [ID] where Element == CfTreeItem<ID> {
    flatMap { ids.contains($0.id) ? [$0.id] : $0.children.topItems(ids) }
  }
}
