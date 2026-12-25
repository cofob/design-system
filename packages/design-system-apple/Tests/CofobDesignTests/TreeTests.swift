import Testing

@testable import CofobDesign

struct TreeTests {
  typealias Item = CfTreeItem<String>

  private let items = [
    Item("a", id: "a", children: [Item("b", id: "b"), Item("c", id: "c"), Item("d", id: "d")]),
    Item("e", id: "e"),
  ]

  /// For example "a(b c d) e".
  private func text(_ items: [Item]) -> String {
    items.map { $0.children.isEmpty ? $0.id : "\($0.id)(\(text($0.children)))" }.joined(separator: " ")
  }

  @Test func movesItems() {
    #expect(text(items.moved(CfTreeMove(ids: ["b", "d"], target: "e", place: .before))) == "a(c) b d e")
    #expect(text(items.moved(CfTreeMove(ids: ["e"], target: "c", place: .after))) == "a(b c e d)")
    #expect(text(items.moved(CfTreeMove(ids: ["c"], target: "e", place: .inside))) == "a(b d) e(c)")
  }

  @Test func keepsItemsThatMoveIntoThemselves() {
    #expect(text(items.moved(CfTreeMove(ids: ["a"], target: "b", place: .after))) == "a(b c d) e")
  }

  @Test(arguments: [
    ("c", CfTreeMove<String>.Direction.up, "a(c b d) e"), ("c", .down, "a(b d c) e"),
    ("c", .inside, "a(b(c) d) e"), ("c", .out, "a(b d) c e"), ("a", .down, "e a(b c d)"),
  ])
  func movesByOneStep(id: String, direction: CfTreeMove<String>.Direction, result: String) throws {
    let move = try #require(items.treeMove([id], direction))
    #expect(text(items.moved(move)) == result)
  }

  @Test func movesSeveralItemsByOneStep() throws {
    #expect(text(items.moved(try #require(items.treeMove(["c", "d"], .up)))) == "a(c d b) e")
    #expect(text(items.moved(try #require(items.treeMove(["b", "c"], .down)))) == "a(d b c) e")
    // The children of a selected item move with it.
    #expect(items.treeMove(["a", "b"], .down)?.ids == ["a"])
  }

  @Test func stopsAtTheEnd() {
    #expect(items.treeMove(["b"], .up) == nil)
    #expect(items.treeMove(["b"], .inside) == nil)
    #expect(items.treeMove(["e"], .down) == nil)
    #expect(items.treeMove(["e"], .out) == nil)
  }
}
