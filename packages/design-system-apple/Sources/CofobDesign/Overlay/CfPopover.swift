import SwiftUI

extension View {
  /// The space, the text, and the largest width for the content of a stock `popover`:
  ///
  /// ```swift
  /// Button("Share") { isOpen = true }.popover(isPresented: $isOpen) {
  ///   Text("Only you can see drafts.").cfPopoverContent()
  /// }
  /// ```
  ///
  /// It stays a popover on an iPhone, where the OS otherwise shows a sheet. Escape or a click outside closes it.
  public func cfPopoverContent() -> some View { modifier(CfPopoverContent()) }

  /// A short text for a control below the pointer.
  ///
  /// The OS decides about the time and the place. Touch has no tooltips: there the text is only a hint for assistive
  /// apps, so never put important text here.
  ///
  /// - Parameter shortcut: Only a text after the tooltip. It does not react to the keys: put `keyboardShortcut` on the
  ///   control or in the menu of the app too.
  public func cfTooltip(_ text: LocalizedStringResource, shortcut: KeyboardShortcut? = nil) -> some View {
    help(shortcut.map { Text("\(Text(text)) (\(CfShortcutKeys($0).symbols.joined()))") } ?? Text(text))
  }

  /// Runs the action for Escape in the whole window or sheet.
  func cfOnEscape(_ action: @escaping () -> Void) -> some View {
    background {
      Button(action: action) { Color.clear }
        .keyboardShortcut(.cancelAction)
        .buttonStyle(.plain)
        .focusable(false)
        .frame(width: 1, height: 1)
        .accessibilityHidden(true)
    }
    .cfOnExit(action)
  }
}

private struct CfPopoverContent: ViewModifier {
  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    content
      .cfFont(\.fontMd)
      .foregroundStyle(.cf(\.text))
      .multilineTextAlignment(.leading)
      .fixedSize(horizontal: false, vertical: true)
      .frame(maxWidth: 384, alignment: .leading)
      .padding(metrics.space4)
      .presentationCompactAdaptation(.popover)
  }
}
