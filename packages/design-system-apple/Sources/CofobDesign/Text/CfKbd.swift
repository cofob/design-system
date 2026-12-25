import SwiftUI

/// Keys to press: `CfKbd("Esc")`, `CfKbd("Ctrl", "Shift", "P")`, or `CfKbd(.init("p", modifiers: [.command, .shift]))`.
///
/// It uses the font of the OS, because Manrope has no symbols such as ⌘. The `system` style draws no boxes, like a
/// menu.
public struct CfKbd: View {
  let keys: [Text]
  let separator: Text?
  let label: Text

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - separator: The text between the keys, such as "then" for a sequence.
  ///   - label: The text for assistive apps if the keys are symbols.
  public init(
    _ keys: String..., separator: LocalizedStringResource = "+", label: LocalizedStringResource? = nil
  ) {
    self.keys = keys.map { Text(verbatim: $0) }
    self.separator = Text(separator)
    self.label = label.map { Text($0) } ?? Text(verbatim: keys.joined(separator: " "))
  }

  /// The symbols of the platform in the order of its menus.
  public init(_ shortcut: KeyboardShortcut) {
    let keys = CfShortcutKeys(shortcut)
    self.keys = keys.symbols.map { Text(verbatim: $0) }
    separator = nil
    label = Text(verbatim: keys.names.joined(separator: " "))
  }

  public var body: some View {
    HStack(alignment: .firstTextBaseline, spacing: metrics.densityScale * 4) {
      ForEach(keys.indices, id: \.self) { index in
        if index > 0, let separator { separator.foregroundStyle(.cf(\.textMuted)) }
        key(keys[index])
      }
    }
    .modifier(CfKbdFont())
    .fixedSize()
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(label)
    .accessibilityAddTraits(.isStaticText)
  }

  @ViewBuilder private func key(_ text: Text) -> some View {
    switch theme.style {
    case .cofob:
      let shape = RoundedRectangle(cornerRadius: metrics.radiusXs)
      text
        .fontWeight(.semibold)
        .foregroundStyle(.cf(\.textStrong))
        .padding(.horizontal, 5)
        .padding(.top, 1)
        .padding(.bottom, 2)
        .frame(minWidth: 20)
        .background(.cf(\.surfaceRaised), in: shape)
        // The lower border is 2 pt wide.
        .overlay {
          shape.strokeBorder(.cf(\.borderStrong))
          shape.inset(by: 1).stroke(.cf(\.borderStrong)).offset(y: 0)
            .mask(alignment: .bottom) { Rectangle().frame(height: 2) }
        }
    case .system:
      // The secondary color of the OS has a contrast of 3.4 on iOS.
      text.foregroundStyle(.cf(\.textMuted))
    }
  }
}

private struct CfKbdFont: ViewModifier {
  @Environment(\.self) private var environment

  func body(content: Content) -> some View {
    let size = max(11, CfPlatform.size(environment.cfMetrics.fontMd, in: environment) * 0.8125)
    content.font(.system(.body).scaled(by: size / CfPlatform.pointSize(of: .body)))
  }
}

/// The names and the symbols of a shortcut.
struct CfShortcutKeys: Equatable {
  private(set) var symbols: [String] = []
  private(set) var names: [String] = []

  init(_ shortcut: KeyboardShortcut) {
    let modifiers: [(EventModifiers, String, String)] = [
      (.control, "⌃", "Control"), (.option, "⌥", "Option"), (.shift, "⇧", "Shift"),
      (.command, "⌘", "Command"),
    ]
    for (modifier, symbol, name) in modifiers where shortcut.modifiers.contains(modifier) {
      symbols.append(symbol)
      names.append(name)
    }
    let character = shortcut.key.character
    let special = Self.special[character]
    symbols.append(special?.0 ?? String(character).uppercased())
    names.append(special?.1 ?? String(character).uppercased())
  }

  private static let special: [Character: (String, String)] = [
    KeyEquivalent.return.character: ("↩", "Return"), KeyEquivalent.escape.character: ("⎋", "Escape"),
    KeyEquivalent.tab.character: ("⇥", "Tab"), KeyEquivalent.space.character: ("Space", "Space"),
    KeyEquivalent.delete.character: ("⌫", "Delete"),
    KeyEquivalent.deleteForward.character: ("⌦", "Forward Delete"),
    KeyEquivalent.upArrow.character: ("↑", "Up Arrow"),
    KeyEquivalent.downArrow.character: ("↓", "Down Arrow"),
    KeyEquivalent.leftArrow.character: ("←", "Left Arrow"),
    KeyEquivalent.rightArrow.character: ("→", "Right Arrow"),
    KeyEquivalent.home.character: ("↖", "Home"), KeyEquivalent.end.character: ("↘", "End"),
    KeyEquivalent.pageUp.character: ("⇞", "Page Up"), KeyEquivalent.pageDown.character: ("⇟", "Page Down"),
  ]
}
