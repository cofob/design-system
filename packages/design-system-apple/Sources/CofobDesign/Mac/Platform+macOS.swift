#if os(macOS)
  import SwiftUI

  /// The decisions that differ between the Mac and touch devices.
  enum CfPlatform {
    static let defaultDensity = CfDensity.compact
    static let hasPointer = true
    /// The OS has check boxes and radio buttons.
    static let hasStockChoices = true
    /// The labels of a stock form are next to their controls.
    static let alignsLabelsToControls = true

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
    func cfResizePointer() -> some View { pointerStyle(.columnResize) }
    func cfNumberKeyboard() -> some View { self }
    func cfStockCheckbox() -> some View { toggleStyle(.checkbox) }

    @ViewBuilder func cfStockRadioGroup(isHorizontal: Bool) -> some View {
      if isHorizontal {
        pickerStyle(.radioGroup).horizontalRadioGroupLayout()
      } else {
        pickerStyle(.radioGroup)
      }
    }
  }
#endif
