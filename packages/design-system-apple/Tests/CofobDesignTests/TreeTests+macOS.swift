#if os(macOS)
  import AppKit
  import SwiftUI
  import Testing

  @testable import CofobDesign

  extension WindowTests {
    /// The keys and the accessibility tree of a `CfTree`. `DataUITests` clicks its rows.
    @MainActor
    struct TreeTests {
      @Observable final class Model {
        var items = [
          CfTreeItem(
            "Europe", id: "europe",
            children: [CfTreeItem("Paris", id: "paris"), CfTreeItem("Rome", id: "rome")]),
          CfTreeItem("Asia", id: "asia"),
        ]
        var selection: String? = "europe"
        var expanded: Set<String> = []
        var renaming: String?
        var events: [String] = []
      }

      private struct Page: View {
        @Bindable var model: Model

        var body: some View {
          VStack {
            TextField("Field", text: .constant(""))
            CfTree("Regions", model.items, selection: $model.selection, expanded: $model.expanded)
              .onOpen { model.events.append("open \($0)") }
              .onRename($model.renaming, label: "New name") { model.events.append("\($0) is \($1)") }
              .onMove { model.items = model.items.moved($0) }
          }
          .frame(height: 300)
          .cofobTheme()
        }
      }

      let model = Model()

      private func open() throws -> TestWindow {
        let window = TestWindow(Page(model: model))
        window.becomeKey()
        window.makeFirstResponder(try #require(window.element(.outline, label: "Regions") as? NSOutlineView))
        return window
      }

      @Test func opensAndClosesWithTheArrows() async throws {
        let window = try open()
        defer { window.close() }
        window.press(.right)
        #expect(await window.wait { model.expanded == ["europe"] })
        #expect(await window.wait { window.element(.staticText, label: "Paris") != nil })
        window.press(.right)
        #expect(await window.wait { model.selection == "paris" })
        window.settle()
        window.press(.left)
        #expect(await window.wait { model.selection == "europe" })
        window.settle()
        window.press(.left)
        #expect(await window.wait { model.expanded.isEmpty })
        window.settle()
        window.press(.enter)
        #expect(await window.wait { model.events == ["open europe"] })
      }

      @Test func movesWithOption() async throws {
        let window = try open()
        defer { window.close() }
        window.press(.down, .option)
        #expect(await window.wait { model.items.map(\.id) == ["asia", "europe"] })
      }

      private func hasField(_ window: TestWindow) -> Bool {
        model.renaming != nil && window.firstResponder is NSText
      }

      @Test func savesANameWithReturnAndNotWithEscape() async throws {
        let window = try open()
        defer { window.close() }
        window.press(.f2)
        #expect(await window.wait { hasField(window) })
        window.press(.digit8)
        window.settle()
        window.press(.escape)
        #expect(await window.wait { model.renaming == nil })
        // The list has the focus again.
        #expect(await window.wait { window.firstResponder is NSOutlineView })
        #expect(model.events.isEmpty)
        window.press(.f2)
        #expect(await window.wait { hasField(window) })
        window.press(.digit8)
        window.settle()
        window.press(.enter)
        #expect(await window.wait { model.events == ["europe is 8"] })
      }

      /// The list has no focus when a button starts the new name.
      @Test func focusesTheFieldOfANewName() async throws {
        let window = try open()
        defer { window.close() }
        window.makeFirstResponder(nil)
        model.renaming = "asia"
        #expect(
          await window.wait { hasField(window) },
          "\(String(describing: window.firstResponder)) \(window.elements(.textField).map { "\(String(describing: $0.accessibilityLabel?()))" })"
        )
      }

      /// A row says its name and its level. An element without a role would be only a group.
      @Test func givesTheRowsARole() throws {
        let window = try open()
        defer { window.close() }
        let row = try #require(window.element(.staticText, label: "Europe"))
        #expect("\(row.accessibilityValue?() ?? "")" == "Collapsed, Level 1")
      }
    }

    @MainActor
    struct TableTests {
      private struct Row: Identifiable { let id: String }

      /// A stock check box loses its name with its label.
      @Test(arguments: CfStyle.allCases) func namesTheCheckboxOfARow(_ style: CfStyle) {
        let window = TestWindow(
          CfTableCheckbox("Select Ada", id: "ada", selection: .constant([])) { CfTableTitle("Ada") }
            .cofobTheme(CofobTheme(style: style)))
        defer { window.close() }
        #expect(window.element(.checkBox, label: "Select Ada") != nil)
      }

      /// A person with a mouse must see that columns wider than the window scroll.
      @Test func hidesOnlyTheVerticalBarOfAShortTable() throws {
        let window = TestWindow(
          Table([Row(id: "Ada")]) {
            TableColumn("Name", value: \.id).width(400)
            TableColumn("Team", value: \.id).width(400)
          }
          .cfTable("Members", rows: 1).cofobTheme())
        defer { window.close() }
        let table = try #require(window.scrollViews.first { $0.documentView is NSTableView })
        #expect(table.documentView?.frame.width ?? 0 > table.contentSize.width)
        #expect(table.hasHorizontalScroller)
        #expect(!table.hasVerticalScroller)
      }

      /// Only the text and not the gray bars.
      @Test func saysThatATableLoads() {
        let window = TestWindow(
          Table([Row(id: "Ada")]) { TableColumn("Name", value: \.id) }
            .cfTable("Members", rows: 1).cfTableSkeleton(true, label: "Loading members"))
        defer { window.close() }
        #expect(window.element(.outline) == nil)
        #expect(
          window.elements(.staticText).map { "\($0.accessibilityValue?() ?? "")" } == ["Loading members"])
      }
    }
  }
#endif
