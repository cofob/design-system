#if os(iOS)
  import SwiftUI

  /// The decisions that differ between the Mac and touch devices.
  package enum CfPlatform {
    package static func image(_ data: Data) -> Image? { UIImage(data: data).map { Image(uiImage: $0) } }

    static let defaultDensity = CfDensity.comfortable
    static let hasPointer = false
    /// The package draws check boxes and radio buttons with symbols of the OS.
    static let hasStockChoices = false
    static let alignsLabelsToControls = false
    /// iOS does not open an alert while the last one is closing.
    static let alertClosingTime = Duration.milliseconds(600)
    static let closesDialogsAtTheBottom = false

    /// A `TextEditor` cannot undo the changes of the app.
    static let hasTextHistory = false

    /// The undo manager of the focused text view.
    @MainActor static var focusedUndoManager: UndoManager? {
      let finder = CfUndoFinder()
      UIApplication.shared.sendAction(
        #selector(UIResponder.cfFindUndoManager(_:)), to: nil, from: finder, for: nil)
      return finder.manager
    }

    /// The margins of a stock `TextEditor` around its text, with the opposite sign.
    static let textEditorInsets = EdgeInsets(top: -8, leading: -5, bottom: -8, trailing: -5)

    /// The smallest width in which the days of the stock calendar fit.
    static let calendarWidth = 300.0

    /// A touch has no modifier keys.
    static let stepScale = 1.0

    /// A touch adds a row to the selection of a list with several values, like Command and a click on a Mac.
    static let clickModifiers = EventModifiers.command

    /// A double tap to open a row would be hard to find.
    static let opensWithOnePress = true

    @MainActor static func writeClipboard(_ text: String) -> Bool {
      UIPasteboard.general.string = text
      return true
    }

    /// The only place that reads the sizes of a density step.
    static func metrics(in environment: EnvironmentValues) -> CfMetrics {
      var metrics: CfMetrics =
        switch environment.cofobTheme.density {
        case .comfortable: .comfortable
        case .compact: .compact
        case .dense: denseForTouch
        }
      metrics.targetSize = targetSize(in: environment)
      return metrics
    }

    /// The heights that tokens.css has for a coarse pointer.
    private static let denseForTouch: CfMetrics = {
      var metrics = CfMetrics.dense
      metrics.controlHeightXs = 24
      metrics.controlHeightSm = 28
      metrics.controlHeightMd = 32
      metrics.controlHeightLg = 36
      metrics.rowHeightSm = 24
      metrics.rowHeightMd = 28
      metrics.rowHeightLg = 36
      return metrics
    }()

    /// The smallest side of the area that a finger can press.
    static func targetSize(in environment: EnvironmentValues) -> Double {
      let isDense =
        environment.cfDenseTargets && environment.cofobTheme.density == .dense
        && environment.horizontalSizeClass == .regular
      return isDense ? 28 : 44
    }

    static func size(_ size: CfFontSize, in environment: EnvironmentValues) -> Double {
      environment.horizontalSizeClass == .regular ? size.large : size.small
    }

    /// The size for the Dynamic Type setting of the environment.
    @MainActor static func scaled(
      _ size: Double, relativeTo style: Font.TextStyle, in environment: EnvironmentValues
    ) -> Double {
      let category = UIContentSizeCategory(environment.dynamicTypeSize)
      return UIFontMetrics(forTextStyle: native(style)).scaledValue(
        for: size, compatibleWith: UITraitCollection(preferredContentSizeCategory: category))
    }

    static func pointSize(of style: Font.TextStyle) -> Double {
      let traits = UITraitCollection(preferredContentSizeCategory: .large)
      return UIFont.preferredFont(forTextStyle: native(style), compatibleWith: traits).pointSize
    }

    private static func native(_ style: Font.TextStyle) -> UIFont.TextStyle {
      switch style {
      case .caption: .caption1
      case .subheadline: .subheadline
      case .title3: .title3
      case .title2: .title2
      case .title: .title1
      case .largeTitle: .largeTitle
      default: .body
      }
    }

    static func spinnerSize(_ size: CfControlSize) -> ControlSize {
      switch size {
      case .sm: .small
      case .md: .regular
      case .lg: .large
      }
    }

    /// Stock segments are 31 pt high, or 48 pt with the size `large`.
    static func segmentedControlSize(
      _ size: CfControlSize, density: CfDensity, target: Double
    ) -> ControlSize { target > 31 ? .large : .regular }

    /// The size of a stock control.
    static func controlSize(_ size: CfControlSize, density: CfDensity) -> ControlSize {
      let steps: [ControlSize] = [.mini, .small, .regular, .large]
      let base = density == .comfortable ? 1 : 0
      let offset =
        switch size {
        case .sm: 0
        case .md: 1
        case .lg: 2
        }
      return steps[base + offset]
    }
  }

  /// A touch drag has no key to cancel it.
  @MainActor final class CfEscapeMonitor {
    init(action: @escaping @MainActor () -> Void) {}
    func stop() {}
  }

  extension View {
    /// Follows a finger, also while the page scrolls. The last call has no point.
    func cfScrub(_ action: @escaping (CGPoint?) -> Void) -> some View {
      gesture(CfScrubGesture(action: action))
    }
    func cfResizePointer() -> some View { self }
    func cfFocusOnClick() -> some View { self }
    @ViewBuilder func cfToolbarButton(_ isOn: Bool) -> some View {
      if isOn { buttonStyle(.borderless) } else { self }
    }
    func cfMeterElement(_ label: Text, fraction: Double) -> some View {
      accessibilityElement(children: .ignore).accessibilityLabel(label)
    }
    func cfOnExit(_ action: @escaping () -> Void) -> some View { self }
    func cfListRowBackground(isSelected: Bool) -> some View {
      modifier(CfListRowBackground(isSelected: isSelected))
    }
    /// The OS does it.
    func cfReturnsFocus() -> some View { self }
    func cfDialogFrame(width: Double) -> some View { frame(maxHeight: .infinity, alignment: .top) }
    func cfCover(isPresented: Binding<Bool>, @ViewBuilder content: @escaping () -> some View) -> some View {
      fullScreenCover(isPresented: isPresented, content: content)
    }
    /// The part of a view that the OS lifts above the page with a context menu.
    func cfMenuPreview(_ shape: some Shape) -> some View { contentShape(.contextMenuPreview, shape) }
    func cfPaletteFrame() -> some View { frame(maxHeight: .infinity, alignment: .top) }
    func cfNarrowTable() -> some View { modifier(CfNarrowTable()) }
    func cfProminentText(_ isProminent: Bool) -> some View {
      modifier(CfProminentText(isProminent: isProminent))
    }
    /// The decimal pad has no minus.
    func cfNumberKeyboard() -> some View { keyboardType(.numbersAndPunctuation) }
    /// Not in use, see `hasStockChoices`.
    func cfStockCheckbox() -> some View { self }
    /// Without it the message makes a second element around the switch.
    func cfMergesToggle() -> some View { accessibilityElement(children: .combine) }
    func cfStockRadioGroup(isHorizontal: Bool) -> some View { self }
  }

  /// A `DragGesture` without a smallest distance stops the page from scrolling, also a simultaneous one.
  private struct CfScrubGesture: UIGestureRecognizerRepresentable {
    let action: (CGPoint?) -> Void

    final class Coordinator: NSObject, UIGestureRecognizerDelegate {
      func gestureRecognizer(
        _ gesture: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer
      ) -> Bool { true }
    }

    func makeCoordinator(converter: CoordinateSpaceConverter) -> Coordinator { Coordinator() }

    func makeUIGestureRecognizer(context: Context) -> UILongPressGestureRecognizer {
      let gesture = UILongPressGestureRecognizer()
      gesture.minimumPressDuration = 0
      gesture.allowableMovement = .infinity
      gesture.cancelsTouchesInView = false
      gesture.delegate = context.coordinator
      return gesture
    }

    func handleUIGestureRecognizerAction(_ gesture: UILongPressGestureRecognizer, context: Context) {
      switch gesture.state {
      case .began, .changed: action(context.converter.localLocation)
      default: action(nil)
      }
    }
  }

  /// A cell of a wide table cuts a long text. The narrow table of an iPhone does not. The wide table of an iPad has
  /// titles that sort.
  private struct CfNarrowTable: ViewModifier {
    @Environment(\.dynamicTypeSize) private var textSize
    @Environment(\.horizontalSizeClass) private var width

    func body(content: Content) -> some View {
      content.environment(\.horizontalSizeClass, textSize.isAccessibilitySize ? .compact : width)
        .buttonStyle(TableHeaderStyle())
        // With a hardware keyboard, the iPad fills the selected row with the tint and does not make its text white.
        .tint(CfColor(token: \.accentSoft))
    }
  }

  /// In the stock header only the line of the title takes a touch. The header reads the button style, so this makes
  /// the area as high as the header: 44 pt. The cells get it too, for a button without a style of its own.
  private struct TableHeaderStyle: ButtonStyle {
    @Environment(\.isEnabled) private var isEnabled

    func makeBody(configuration: Configuration) -> some View {
      configuration.label
        .opacity(configuration.isPressed || !isEnabled ? 0.5 : 1)
        // Below the title, because the titles that do not sort are at the top of the header.
        .padding(.bottom, 4)
        .contentShape([.interaction, .accessibility], HeaderArea())
    }

    private struct HeaderArea: Shape {
      func path(in rect: CGRect) -> Path { Path(rect.insetBy(dx: 0, dy: -11)) }
    }
  }

  /// The text of a stock button on the accent color takes the text color around the button.
  private struct CfProminentText: ViewModifier {
    let isProminent: Bool

    @Environment(\.isEnabled) private var isEnabled

    func body(content: Content) -> some View {
      if isProminent, isEnabled { content.foregroundStyle(.cf(\.accentSolidContrast)) } else { content }
    }
  }

  /// The OS gives each row the color of its own pages and a gray selection.
  private struct CfListRowBackground: ViewModifier {
    let isSelected: Bool

    @Environment(\.cofobTheme) private var theme

    func body(content: Content) -> some View {
      if theme.style == .cofob {
        content
          // The iPad makes the text of the selection white, for its own strong background.
          .environment(\.backgroundProminence, .standard)
          .listRowBackground(Rectangle().fill(.cf(isSelected ? \.accentSoft : \.transparent)))
      } else {
        content
      }
    }
  }

  @MainActor private final class CfUndoFinder: NSObject {
    var manager: UndoManager?
  }

  extension UIResponder {
    @objc fileprivate func cfFindUndoManager(_ finder: Any?) {
      (finder as? CfUndoFinder)?.manager = undoManager
    }
  }
#endif
