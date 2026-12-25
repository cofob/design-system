#if os(macOS)
  import SwiftUI

  /// The decisions that differ between the Mac and touch devices.
  package enum CfPlatform {
    package static func image(_ data: Data) -> Image? { NSImage(data: data).map { Image(nsImage: $0) } }

    static let defaultDensity = CfDensity.compact
    static let hasPointer = true
    /// The OS has check boxes and radio buttons.
    static let hasStockChoices = true
    /// The labels of a stock form are next to their controls.
    static let alignsLabelsToControls = true
    static let alertClosingTime = Duration.zero
    /// A sheet has a button at the bottom and no cross.
    static let closesDialogsAtTheBottom = true

    @MainActor static func writeClipboard(_ text: String) -> Bool {
      NSPasteboard.general.clearContents()
      return NSPasteboard.general.setString(text, forType: .string)
    }

    /// Ten steps with Shift, a tenth of a step with Option.
    @MainActor static var stepScale: Double {
      let flags = NSEvent.modifierFlags
      return flags.contains(.shift) ? 10 : flags.contains(.option) ? 0.1 : 1
    }

    /// The only place that reads the sizes of a density step.
    static func metrics(in environment: EnvironmentValues) -> CfMetrics {
      switch environment.cofobTheme.density {
      case .comfortable: .comfortable
      case .compact: .compact
      case .dense: .dense
      }
    }

    /// The size of a window does not change the type.
    static func size(_ size: CfFontSize, in environment: EnvironmentValues) -> Double { size.small }

    /// The Mac has no Dynamic Type.
    @MainActor static func scaled(
      _ size: Double, relativeTo style: Font.TextStyle, in environment: EnvironmentValues
    ) -> Double { size }

    static func pointSize(of style: Font.TextStyle) -> Double {
      let native: NSFont.TextStyle =
        switch style {
        case .caption: .caption1
        case .subheadline: .subheadline
        case .title3: .title3
        case .title2: .title2
        case .title: .title1
        case .largeTitle: .largeTitle
        default: .body
        }
      return NSFont.preferredFont(forTextStyle: native).pointSize
    }

    static func spinnerSize(_ size: CfControlSize) -> ControlSize { size == .lg ? .regular : .small }

    /// The size of a stock control.
    static func controlSize(_ size: CfControlSize, density: CfDensity) -> ControlSize {
      let steps: [ControlSize] = [.mini, .small, .regular, .large, .extraLarge]
      let base =
        switch density {
        case .comfortable: 3
        case .compact: 2
        case .dense: 1
        }
      let offset =
        switch size {
        case .sm: -1
        case .md: 0
        case .lg: 1
        }
      return steps[base + offset]
    }
  }

  /// Waits for Escape during a drag. The same key must not also close a dialog.
  @MainActor final class CfEscapeMonitor {
    private var monitor: Any?

    init(action: @escaping @MainActor () -> Void) {
      monitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { event in
        guard event.keyCode == 53 else { return event }
        action()
        return nil
      }
    }

    func stop() {
      if let monitor { NSEvent.removeMonitor(monitor) }
      monitor = nil
    }
  }

  extension View {
    /// Follows a press and a drag. The last call has no point.
    func cfScrub(_ action: @escaping (CGPoint?) -> Void) -> some View {
      simultaneousGesture(
        DragGesture(minimumDistance: 0).onChanged { action($0.location) }.onEnded { _ in action(nil) })
    }
    func cfResizePointer() -> some View { pointerStyle(.columnResize) }
    /// A text field takes Escape before a button with the shortcut, and a sheet then closes.
    func cfOnExit(_ action: @escaping () -> Void) -> some View { onExitCommand(perform: action) }
    /// The Mac draws the selection in its accent color.
    func cfListRowBackground(isSelected: Bool) -> some View { self }
    /// The Mac has no accessibility text sizes.
    func cfNarrowTable() -> some View { self }
    /// The Mac sets this color itself, also in a window in the background.
    func cfProminentText(_ isProminent: Bool) -> some View { self }
    func cfNumberKeyboard() -> some View { self }
    /// A sheet of the Mac gets the size of its content.
    func cfDialogFrame(width: Double) -> some View { frame(width: width).frame(maxHeight: 640) }
    /// The largest sheet that fits a small screen. The person can make it larger.
    func cfCover(isPresented: Binding<Bool>, @ViewBuilder content: @escaping () -> some View) -> some View {
      sheet(isPresented: isPresented) {
        content().frame(minWidth: 640, idealWidth: 1000, minHeight: 480, idealHeight: 700)
      }
    }
    /// A context menu of the Mac shows only its buttons.
    func cfMenuPreview(_ shape: some Shape) -> some View { self }
    func cfPaletteFrame() -> some View { frame(width: 560, height: 400) }
    func cfStockCheckbox() -> some View { toggleStyle(.checkbox) }
    /// A merged element would hide the focus of the switch from assistive apps.
    func cfMergesToggle() -> some View { self }

    /// The buttons of a bar inside of a window.
    @ViewBuilder func cfToolbarButton(_ isOn: Bool) -> some View {
      if isOn { buttonStyle(.accessoryBar) } else { self }
    }

    /// A click on a row selects it, but the focus and the arrow keys stay in another list that has the focus.
    func cfFocusOnClick() -> some View { modifier(CfFocusOnClick()) }

    /// The Mac has no role for a stock `Gauge`, so VoiceOver would not say what it is.
    func cfMeterElement(_ label: Text, fraction: Double) -> some View {
      accessibilityRepresentation { ProgressView(value: fraction) { label } }
    }

    @ViewBuilder func cfStockRadioGroup(isHorizontal: Bool) -> some View {
      if isHorizontal {
        pickerStyle(.radioGroup).horizontalRadioGroupLayout()
      } else {
        pickerStyle(.radioGroup)
      }
    }
  }

  private struct CfFocusOnClick: ViewModifier {
    @FocusState private var isFocused: Bool

    func body(content: Content) -> some View {
      content
        .focused($isFocused)
        .simultaneousGesture(TapGesture().onEnded { if !isInTextField { isFocused = true } })
    }

    /// A text field in a cell already has the focus.
    private var isInTextField: Bool {
      guard let event = NSApp.currentEvent, let editor = event.window?.firstResponder as? NSText else {
        return false
      }
      return editor.convert(editor.bounds, to: nil).contains(event.locationInWindow)
    }
  }
#endif
