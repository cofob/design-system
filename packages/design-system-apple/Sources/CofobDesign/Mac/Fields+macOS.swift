#if os(macOS)
  import SwiftUI

  extension CfPlatform {
    /// The smallest width in which the days of the stock calendar fit.
    static let calendarWidth = 140.0

    /// A `TextEditor` can undo the changes of the app.
    static let hasTextHistory = true
    @MainActor static var focusedUndoManager: UndoManager? { nil }

    /// The margins of a stock `TextEditor` around its text, with the opposite sign.
    static let textEditorInsets = EdgeInsets(top: 0, leading: -5, bottom: 0, trailing: -5)

    /// The keys that the user holds during a click.
    @MainActor static var clickModifiers: EventModifiers {
      let flags = NSEvent.modifierFlags
      var modifiers: EventModifiers = []
      if flags.contains(.command) { modifiers.insert(.command) }
      if flags.contains(.shift) { modifiers.insert(.shift) }
      return modifiers
    }

    /// A click selects a row, and a double click opens it.
    static let opensWithOnePress = false

    static func segmentedControlSize(
      _ size: CfControlSize, density: CfDensity, target: Double
    ) -> ControlSize { controlSize(size, density: density) }
  }

  extension View {
    /// Gives a button inside a field the height of a target.
    func cfTargetOverflow() -> some View { contentShape(.rect) }
  }
#endif
