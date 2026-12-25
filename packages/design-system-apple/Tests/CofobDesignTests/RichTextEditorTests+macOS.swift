#if os(macOS)
  import AppKit
  import CofobMarkdown
  import SwiftUI
  import Testing

  @testable import CofobDesign

  extension WindowTests {
    /// Input from the keyboard in the stock text view.
    @MainActor struct RichTextEditorTests {
      private func open(_ state: CfRichTextState, maxLength: Int? = nil) throws -> (TestWindow, NSTextView) {
        let window = TestWindow(CfRichTextEditor("Note", state: state, maxLength: maxLength).cofobTheme())
        window.becomeKey()
        func find(_ view: NSView) -> NSTextView? {
          view as? NSTextView ?? view.subviews.lazy.compactMap(find).first
        }
        let view = try #require(window.contentView.flatMap(find))
        window.makeFirstResponder(view)
        window.settle()
        return (window, view)
      }

      private func type(_ text: String, in window: TestWindow, _ view: NSTextView) {
        for character in text {
          if character == "\n" {
            window.press(.enter)
          } else {
            view.insertText(String(character), replacementRange: view.selectedRange())
          }
          window.settle()
        }
      }

      @Test func makesHeadingsAndLists() throws {
        let state = CfRichTextState()
        let (window, view) = try open(state)
        defer { window.close() }
        type("## Plan\nText\n- a\nb\n\n1. c\nd", in: window, view)
        #expect(state.value.markdown == "## Plan\n\nText\n\n- a\n- b\n\n1. c\n2. d")
        #expect(view.string == "Plan\nText\n\u{2022}\ta\n\u{2022}\tb\n1.\tc\n2.\td")
      }

      /// The OS has a step for the character of the person and one for the bullet, and nobody must see the text between.
      @Test func undoesEachStep() async throws {
        let state = CfRichTextState(CfRichText("Plan"))
        let (window, view) = try open(state)
        defer { window.close() }
        view.setSelectedRange(NSRange(location: 4, length: 0))
        window.settle()
        type("\n- a\nb", in: window, view)
        #expect(view.string == "Plan\n\u{2022}\ta\n\u{2022}\tb")
        state.undo()
        #expect(await window.wait { view.string == "Plan\n\u{2022}\ta\n\u{2022}\t" })
        state.undo()
        #expect(await window.wait { view.string == "Plan\n\u{2022}\t" })
        state.undo()
        #expect(await window.wait { view.string == "Plan\n- " })
        state.undo()
        #expect(await window.wait { view.string == "Plan" })
        for _ in 0..<4 {
          let old = view.string
          state.redo()
          #expect(await window.wait { view.string != old })
          try await Task.sleep(for: .milliseconds(100))
        }
        #expect(state.value.markdown == "Plan\n\n- a\n- b")
      }

      @Test func leavesAListWithBackspace() throws {
        let state = CfRichTextState(CfRichText(markdown: "1. a\n2. b\n3. c"))
        let (window, view) = try open(state)
        defer { window.close() }
        view.setSelectedRange(NSRange(location: 8, length: 0))
        window.settle()
        view.deleteBackward(nil)
        window.settle()
        #expect(state.value.markdown == "1. a\n\nb\n\n1. c")
        #expect(view.string == "1.\ta\nb\n1.\tc")
      }

      @Test func keepsTheCursorOutOfTheMarker() throws {
        let state = CfRichTextState(CfRichText(markdown: "a\n\n- b"))
        let (window, view) = try open(state)
        defer { window.close() }
        view.setSelectedRange(NSRange(location: 2, length: 0))
        window.settle()
        #expect(view.selectedRange() == NSRange(location: 4, length: 0))
        window.press(.left)
        window.settle()
        #expect(view.selectedRange() == NSRange(location: 1, length: 0))
      }

      @Test func formatsTheSelection() throws {
        let state = CfRichTextState(CfRichText("one two"))
        let (window, view) = try open(state)
        defer { window.close() }
        view.setSelectedRange(NSRange(location: 0, length: 3))
        window.settle()
        #expect(!state.isActive(.bold))
        state.toggle(.bold)
        window.settle()
        #expect(state.isActive(.bold))
        state.setLink(URL(string: "https://example.com"))
        window.settle()
        #expect(state.value.markdown == "[**one**](https://example.com) two")
        #expect(state.link == URL(string: "https://example.com"))
        view.setSelectedRange(NSRange(location: 7, length: 0))
        window.settle()
        state.toggle(.italic)
        window.settle()
        type("x", in: window, view)
        #expect(state.value.markdown == "[**one**](https://example.com) two*x*")
      }

      @Test func stopsAtTheLimit() throws {
        let state = CfRichTextState(CfRichText(markdown: "- abc"))
        let (window, view) = try open(state, maxLength: 4)
        defer { window.close() }
        view.setSelectedRange(NSRange(location: 5, length: 0))
        window.settle()
        type("defg", in: window, view)
        #expect(state.text == "abcd")
        #expect(view.string == "\u{2022}\tabcd")
      }

      @Test func hasFormatButtons() throws {
        let state = CfRichTextState(CfRichText(markdown: "**bold**"))
        let (window, view) = try open(state)
        defer { window.close() }
        view.setSelectedRange(NSRange(location: 2, length: 0))
        window.settle()
        let bold = try #require(window.elements(.checkBox).first { $0.accessibilityLabel?() == "Bold" })
        #expect((bold.accessibilityValue?() as Any? as? NSNumber)?.boolValue == true)
        #expect(bold.accessibilityPerformPress?() == true)
        window.settle()
        #expect(!state.isActive(.bold))
        #expect(window.element(.textArea, label: "Note") != nil)
      }
    }
  }
#endif
