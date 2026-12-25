#if os(macOS)
  import AppKit
  import SwiftUI
  import Testing

  @testable import CofobDesign

  extension WindowTests {
    /// The keys and the values of the charts, the calendar, and the board.
    @MainActor
    struct RecordTests {
      @Observable final class Model {
        var value: Date?
        var cursor: Double?
        var columns = [
          CfBoardColumn("Open", id: "open", items: [Task(name: "Tent"), Task(name: "Map")]),
          CfBoardColumn("Done", id: "done", items: []),
        ]
        var opened: [String] = []
        var section: String?
      }

      struct Task: Identifiable {
        let name: String
        var id: String { name }
      }

      let model = Model()

      /// Reads the model in its body, so that it follows the changes.
      private struct Page<Content: View>: View {
        @ViewBuilder let content: () -> Content

        var body: some View { VStack(content: content).cofobTheme().environment(\.timeZone, .gmt) }
      }

      private func open(@ViewBuilder _ content: @escaping () -> some View) -> TestWindow {
        let window = TestWindow(Page(content: content))
        window.becomeKey()
        return window
      }

      private func value(_ label: String, in window: TestWindow) -> String {
        let element = window.element(.slider, label: label)
        return element?.accessibilityValueDescription?() ?? "\(element?.accessibilityValue?() ?? "")"
      }

      @Test func readsAChartWithTheKeyboard() async throws {
        let points = [19, 31, 45].enumerated().map { CfLineChartPoint(x: Double($0.offset), y: $0.element) }
        let window = open {
          CfLineChart(
            "Water", series: [CfLineChartSeries("Kettle", points: points)],
            cursor: Binding(get: { model.cursor }, set: { model.cursor = $0 }))
        }
        defer { window.close() }
        window.press(.tab)
        #expect(await window.wait { model.cursor == 2 })
        window.press(.left)
        #expect(await window.wait { model.cursor == 1 })
        window.settle()
        #expect(value("Water", in: window) == "1: Kettle 31")
        window.press(.home)
        #expect(await window.wait { model.cursor == 0 })
        window.press(.end)
        #expect(await window.wait { model.cursor == 2 })
      }

      @Test func readsAnUptimeBarWithTheKeyboard() async throws {
        let periods = ["Up", "Down", "Up"].enumerated().map {
          CfUptimePeriod("Day \($0.offset)", status: $0.element)
        }
        let window = open { CfUptimeBar("API", periods: periods) }
        defer { window.close() }
        window.press(.tab)
        #expect(await window.wait { value("API", in: window) == "Day 2: Up" })
        window.press(.left)
        #expect(await window.wait { value("API", in: window) == "Day 1: Down" })
      }

      @Test func selectsADayWithTheKeyboard() async throws {
        let start = try Date("2026-07-14T00:00:00Z", strategy: .iso8601)
        model.value = start
        let window = open { CfCalendar(selection: Binding(get: { model.value }, set: { model.value = $0 })) }
        defer { window.close() }
        let day = { (text: String) in try? Date("\(text)T00:00:00Z", strategy: .iso8601) }
        window.press(.tab)
        window.press(.right)
        window.press(.space)
        #expect(await window.wait { model.value == day("2026-07-15") })
        window.press(.pageDown)
        window.press(.down)
        window.press(.enter)
        #expect(await window.wait { model.value == day("2026-08-22") })
      }

      @Test func movesACardWithTheKeyboard() async throws {
        let window = open {
          CfBoard(
            model.columns, label: \.name, onOpen: { model.opened.append($0.name) },
            onMove: { model.columns = cfMoveBoardItems(model.columns, $0) }, content: { _ in EmptyView() })
        }
        defer { window.close() }
        let names = { model.columns.map { $0.items.map(\.name) } }
        window.press(.tab)
        window.press(.down, .option)
        #expect(await window.wait { names() == [["Map", "Tent"], []] })
        window.press(.right, .option)
        #expect(await window.wait { names() == [["Map"], ["Tent"]] })
        // The card keeps the focus in its new column.
        #expect(
          await window.wait {
            if model.opened.isEmpty { window.press(.enter) }
            return model.opened == ["Tent"]
          })
      }

      @Test func scrollsToASection() async throws {
        let section = Binding(get: { model.section }, set: { model.section = $0 })
        let window = open {
          CfTableOfContents(
            items: ["a", "b", "c"].map { CfTableOfContentsItem($0, id: $0) }, activeId: section)
          ScrollView {
            VStack {
              ForEach(["a", "b", "c"], id: \.self) { id in
                Text(verbatim: "Section \(id)").frame(height: 400, alignment: .top).cfSection(id)
              }
            }
          }
          .cfSections(activeId: section)
          .frame(height: 200)
        }
        defer { window.close() }
        func scrollView(_ view: NSView) -> NSScrollView? {
          view as? NSScrollView ?? view.subviews.lazy.compactMap(scrollView).first
        }
        let scroll = try #require(window.contentView.flatMap(scrollView))
        let link = try #require(
          (window.elements(.link, label: "b") + window.elements(.button, label: "b")).first)
        #expect(link.accessibilityPerformPress?() == true)
        #expect(await window.wait { model.section == "b" && scroll.contentView.bounds.minY > 0 })
        // The person scrolls back during the animation to the section of the link.
        scroll.contentView.scroll(to: .zero)
        scroll.reflectScrolledClipView(scroll.contentView)
        #expect(
          await window.wait { model.section == "a" },
          "\(model.section ?? "nil") at \(scroll.contentView.bounds.minY)")
      }
    }
  }
#endif
