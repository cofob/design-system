#if os(macOS)
  import AppKit
  import SwiftUI
  import Testing

  @testable import CofobDesign

  extension WindowTests {
    /// The keys and the links of articles and code.
    @MainActor
    struct ArticleTests {
      private func open(_ content: some View) -> TestWindow {
        let window = TestWindow(content.cofobTheme())
        window.becomeKey()
        return window
      }

      @Test func scrollsALongLineWithTheKeyboard() async throws {
        let window = open(CfProseCode(String(repeating: "long line ", count: 100)).frame(width: 300))
        defer { window.close() }
        let scroll = try #require(window.scrollViews.first)
        window.press(.tab)
        window.press(.right)
        #expect(await window.wait { scroll.contentView.bounds.minX > 40 })
        window.press(.left)
        #expect(await window.wait { scroll.contentView.bounds.minX < 1 })
      }

      @Test func changesTheFile() async throws {
        let files = [CfCodeFile("a.yaml", code: "first"), CfCodeFile("b.yaml", code: "second")]
        let window = open(CfCodeBlock(files: files, copyable: false).frame(width: 300))
        defer { window.close() }
        let tab = try #require(window.element(.button, label: "b.yaml"))
        #expect(tab.accessibilityPerformPress?() == true)
        #expect(
          await window.wait {
            window.elements(.staticText).contains {
              "\($0.accessibilityValueDescription?() ?? "")\($0.accessibilityValue?() ?? "")".contains(
                "second")
            }
          })
      }
    }
  }
#endif
