import SwiftUI

/// The steps for undo and redo on iOS. There the steps of a stock text view do nothing after a change by the app, and the
/// text view removes the steps of others from its undo manager.
@MainActor final class CfRichTextHistory {
  struct Step {
    let text: AttributedString
    let selection: AttributedTextSelection
  }

  let manager = UndoManager()
  /// The end of the last typed text. More text there belongs to the same step.
  private var typedEnd: Int?

  init() { manager.groupsByEvent = false }

  /// - Parameter typed: The place of the text that the person typed.
  func add(_ step: Step, typed: Range<Int>? = nil, to state: CfRichTextState) {
    let continues = typed != nil && typed?.lowerBound == typedEnd
    typedEnd = typed?.upperBound
    if continues { return }
    manager.beginUndoGrouping()
    register(step, in: state)
    manager.endUndoGrouping()
  }

  /// Puts one step for undo and one for redo into the undo manager of the text view, for the keys, the menu, and the
  /// gestures of the OS. They call the steps of the editor.
  func connect(to text: UndoManager, of state: CfRichTextState) {
    text.removeAllActions()
    text.groupsByEvent = false
    defer { text.groupsByEvent = true }
    func add(_ action: @escaping @MainActor (CfRichTextState) -> Void) {
      text.beginUndoGrouping()
      text.registerUndo(withTarget: state) { state in MainActor.assumeIsolated { action(state) } }
      text.endUndoGrouping()
    }
    if state.canUndo { add { $0.undo() } }
    if state.canRedo {
      add { state in
        text.registerUndo(withTarget: state) { state in MainActor.assumeIsolated { state.redo() } }
      }
      text.undo()
    }
  }

  private func register(_ step: Step, in state: CfRichTextState) {
    manager.registerUndo(withTarget: state) { [weak self] state in
      MainActor.assumeIsolated {
        self?.register(state.step, in: state)
        self?.typedEnd = nil
        state.restore(step)
      }
    }
  }
}
