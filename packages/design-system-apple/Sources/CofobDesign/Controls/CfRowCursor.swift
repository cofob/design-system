import SwiftUI

/// The selection rules of a list for a press, the arrow keys, and typed letters.
struct CfRowCursor<ID: Hashable> {
  struct Row {
    let id: ID
    let label: String
    var isDisabled = false
  }

  /// The row that has the keyboard.
  var active: ID?
  private var anchor: ID?
  private var query = ""
  private var queryTime = Date.distantPast

  /// The new selection after a press or a key. A disabled row does not change it.
  mutating func select(
    _ id: ID, in selection: Set<ID>, rows: [Row], multiple: Bool, toggle: Bool = false, extend: Bool = false
  ) -> Set<ID> {
    active = id
    guard let index = rows.firstIndex(where: { $0.id == id }), !rows[index].isDisabled else {
      return selection
    }
    if multiple && extend {
      let start =
        rows.firstIndex { $0.id == anchor } ?? rows.firstIndex { selection.contains($0.id) } ?? index
      return Set(rows[min(start, index)...max(start, index)].filter { !$0.isDisabled }.map(\.id))
    }
    anchor = id
    return multiple && toggle ? selection.symmetricDifference([id]) : [id]
  }

  /// The row that is a number of rows away from the active one, or the first or last row.
  func row(after offset: Int, in rows: [Row], selection: Set<ID>) -> ID? {
    guard !rows.isEmpty else { return nil }
    let index = rows.firstIndex { $0.id == current(in: rows, selection: selection) } ?? 0
    return rows[min(max(index + offset, 0), rows.count - 1)].id
  }

  /// The active row, or the one that gets the keyboard first.
  func current(in rows: [Row], selection: Set<ID>) -> ID? {
    if let active, rows.contains(where: { $0.id == active }) { return active }
    return (rows.first { selection.contains($0.id) } ?? rows.first { !$0.isDisabled })?.id
  }

  /// The next row that starts with the typed letters. A pause of half a second starts a new text.
  mutating func type(_ characters: String, at time: Date, in rows: [Row], selection: Set<ID>) -> ID? {
    query = time.timeIntervalSince(queryTime) < 0.5 ? query + characters : characters
    queryTime = time
    let index = rows.firstIndex { $0.id == current(in: rows, selection: selection) } ?? 0
    // One letter goes to the next row, and more letters can stay on the same one.
    let start = query.count == 1 ? index + 1 : index
    let order = rows.indices.map { rows[($0 + start) % rows.count] }
    return order.first {
      !$0.isDisabled
        && $0.label.range(of: query, options: [.anchored, .caseInsensitive, .diacriticInsensitive]) != nil
    }?.id
  }
}
