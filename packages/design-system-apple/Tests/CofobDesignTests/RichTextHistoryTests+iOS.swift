#if os(iOS)
  import Foundation
  import Testing

  @testable import CofobDesign

  /// The keys of the OS need a real keyboard, because a UI test cannot undo in a stock text view either.
  @MainActor struct RichTextHistoryTests {
    @Test func connectsTheUndoOfTheTextView() {
      let state = CfRichTextState(CfRichText("Text"))
      let text = UndoManager()
      func press(_ action: () -> Void) {
        action()
        // The editor does it after each change of the text.
        state.connectHistory(to: text)
      }
      press { state.kind = .heading(2) }
      press { state.kind = .bulletItem }
      #expect(text.canUndo && !text.canRedo)
      press(text.undo)
      #expect(state.kind == .heading(2))
      #expect(text.canUndo && text.canRedo)
      press(text.undo)
      #expect(state.kind == .paragraph)
      #expect(!text.canUndo && text.canRedo)
      press(text.redo)
      press(text.redo)
      #expect(state.kind == .bulletItem)
      #expect(text.canUndo && !text.canRedo)
    }
  }
#endif
