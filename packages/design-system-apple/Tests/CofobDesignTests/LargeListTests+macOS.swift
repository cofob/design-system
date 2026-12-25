#if os(macOS)
  import SwiftUI
  import Testing

  @testable import CofobDesign

  extension WindowTests {
    /// 10,000 rows. Only the rows near the visible area exist.
    @MainActor
    struct LargeListTests {
      /// Counts the rows that SwiftUI makes.
      @MainActor final class Counter { var rows: Set<Int> = [] }

      private struct Row: View {
        let number: Int
        let counter: Counter

        var body: some View {
          let _ = counter.rows.insert(number)
          CfListRow(Text(verbatim: "Row \(number)"), description: Text(verbatim: "Text")) {
            Text(verbatim: "\(number)")
          }
        }
      }

      @Test func makesOnlyTheVisibleRowsOfAList() {
        let counter = Counter()
        let window = TestWindow(
          ScrollView { CfList { ForEach(0..<10_000, id: \.self) { Row(number: $0, counter: counter) } } })
        defer { window.close() }
        #expect((1...200).contains(counter.rows.count))
      }

      @Test func makesOnlyTheVisibleRowsOfAStockList() {
        let counter = Counter()
        let window = TestWindow(
          List(0..<10_000, id: \.self) { Row(number: $0, counter: counter) }.cfListStyle())
        defer { window.close() }
        #expect((1...200).contains(counter.rows.count))
      }

      private struct Item: Identifiable { let id: Int }

      /// The number is not sorted, so the table sorts and shows other rows.
      @Test func makesOnlyTheVisibleRowsOfATable() {
        let counter = Counter()
        let items = (0..<10_000).map { Item(id: $0 * 7919 % 10_000) }
        let order = [KeyPathComparator(\Item.id)]
        let window = TestWindow(
          Table(items.sorted(using: order), sortOrder: .constant(order)) {
            TableColumn("Number", value: \.id) { Row(number: $0.id, counter: counter) }
            TableColumn("Text") { item in Text(verbatim: "Text \(item.id)") }
          }
          .cfTable("Numbers"))
        defer { window.close() }
        #expect((1...200).contains(counter.rows.count))
        #expect(counter.rows.contains(0))
      }

      /// 100 open items with 100 children. A tree has no hook for its rows, so the test asks the list of the Mac.
      @Test func makesOnlyTheVisibleRowsOfATree() throws {
        let items = (0..<100).map { group in
          CfTreeItem(
            "Group \(group)", id: group * 1000,
            children: (1...100).map { CfTreeItem("Item \($0)", id: group * 1000 + $0) })
        }
        @State var selection: Int?
        let start = ContinuousClock.now
        let window = TestWindow(
          CfTree("Numbers", items, selection: $selection, open: Set(items.map(\.id))))
        defer { window.close() }
        #expect(ContinuousClock.now - start < .seconds(3))
        let table = try #require(window.contentView.flatMap(Self.table))
        #expect(table.numberOfRows == 10_100)
        var count = 0
        table.enumerateAvailableRowViews { _, _ in count += 1 }
        #expect((1...200).contains(count))
      }

      private static func table(below view: NSView) -> NSTableView? {
        view as? NSTableView ?? view.subviews.lazy.compactMap(table).first
      }
    }
  }
#endif
