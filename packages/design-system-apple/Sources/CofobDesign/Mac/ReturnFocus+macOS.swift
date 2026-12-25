#if os(macOS)
  import SwiftUI

  extension View {
    /// Gives the focus back to the control that had it before the sheet. Without it, the window has no focus after a
    /// sheet in which a text field had the focus.
    func cfReturnsFocus() -> some View { background { CfReturnFocus() } }
  }

  private struct CfReturnFocus: NSViewRepresentable {
    func makeNSView(context: Context) -> CfReturnFocusView { CfReturnFocusView() }
    func updateNSView(_ view: CfReturnFocusView, context: Context) {}
  }

  private final class CfReturnFocusView: NSView {
    /// The focus of a window. A text field that has the focus is the delegate of the shared editor.
    private struct Focus {
      weak var window: NSWindow?
      weak var control: NSResponder?

      @MainActor init(_ window: NSWindow) {
        self.window = window
        let editor = window.firstResponder as? NSText
        control =
          editor?.isFieldEditor == true ? editor?.delegate as? NSResponder : window.firstResponder
      }

      @MainActor func restore() {
        guard let window, window.isVisible, window.firstResponder === window, let control, control !== window
        else { return }
        window.makeFirstResponder(control)
      }
    }

    private var focus: Focus?
    private var observer: (any NSObjectProtocol)?

    /// SwiftUI takes the focus from the window before the sheet begins, and the sheet knows its parent only later.
    override func viewWillMove(toWindow newWindow: NSWindow?) {
      if newWindow == nil {
        giveBack()
      } else if focus == nil, observer == nil {
        let focuses = NSApplication.shared.windows.map(Focus.init)
        observer = NotificationCenter.default.addObserver(
          forName: NSWindow.willBeginSheetNotification, object: nil, queue: nil
        ) { [weak self] note in
          let parent = note.object as? NSWindow
          MainActor.assumeIsolated { self?.keep(focuses.first { $0.window === parent }) }
        }
      }
    }

    private func keep(_ focus: Focus?) {
      self.focus = focus
      if let observer { NotificationCenter.default.removeObserver(observer) }
      observer = nil
    }

    private func giveBack() {
      let focus = focus
      keep(nil)
      guard let focus else { return }
      Task {
        // The window can lose the focus some turns after the sheet is away.
        for _ in 0..<10 {
          focus.restore()
          try? await Task.sleep(for: .milliseconds(50))
        }
      }
    }
  }
#endif
