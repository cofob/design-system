#if os(macOS)
  import AppKit
  import SwiftUI
  import Testing

  /// The tests that draw views. They run one after the other: an app has only one focus, and all of them need the main
  /// actor, so a test that waits for a view would wait for all other tests at each step.
  @Suite(.serialized) struct WindowTests {}

  /// A window outside of the screen for the accessibility tree of a view.
  @MainActor
  class TestWindow: NSWindow {
    init(_ view: some View) {
      super.init(
        contentRect: NSRect(x: -4000, y: -4000, width: 480, height: 400), styleMask: [.titled],
        backing: .buffered,
        defer: false)
      NSApplication.shared.setActivationPolicy(.accessory)
      // SwiftUI builds the tree only for an assistive app. This attribute has no property.
      let selector = NSSelectorFromString("accessibilitySetValue:forAttribute:")
      NSApplication.shared.perform(selector, with: true, with: "AXEnhancedUserInterface")
      isReleasedWhenClosed = false
      contentView = NSHostingView(rootView: view)
      orderBack(nil)
      settle()
    }

    /// Waits until the condition is true. The tasks of the main actor run only in an async test.
    func wait(_ condition: () -> Bool) async -> Bool {
      let end = ContinuousClock.now + .seconds(20)
      while ContinuousClock.now < end {
        if condition() { return true }
        try? await Task.sleep(for: .milliseconds(20))
      }
      return false
    }

    func settle() { RunLoop.main.run(until: .now + 0.1) }

    func element(
      _ role: NSAccessibility.Role, subrole: NSAccessibility.Subrole? = nil, label: String? = nil
    ) -> AnyObject? {
      elements(role, subrole: subrole, label: label).first
    }

    func elements(
      _ role: NSAccessibility.Role, subrole: NSAccessibility.Subrole? = nil, label: String? = nil
    ) -> [AnyObject] {
      elements(below: contentView as Any).filter {
        $0.accessibilityRole?() == role && (subrole == nil || $0.accessibilitySubrole?() == subrole)
          && (label == nil || $0.accessibilityLabel?() == label)
      }
    }

    private func elements(below element: Any) -> [AnyObject] {
      let children = (element as AnyObject).accessibilityChildren?() ?? Self.tableChildren(of: element)
      return [element as AnyObject] + children.flatMap(elements)
    }
  }

  extension TestWindow {
    /// The rows and cells of a stock table have only the old attributes.
    fileprivate static func tableChildren(of element: Any) -> [Any] {
      let selector = NSSelectorFromString("accessibilityAttributeValue:")
      let type = "\(type(of: element))"
      guard let element = element as? NSObject, element.responds(to: selector),
        type.hasPrefix("NSTable") || type.hasPrefix("NSOutline")
      else { return [] }
      let children = element.perform(selector, with: NSAccessibility.Attribute.children.rawValue)
      return children?.takeUnretainedValue() as? [Any] ?? []
    }
  }

  /// A key for `TestWindow.press`.
  enum TestKey: UInt16 {
    case left = 123
    case right = 124
    case down = 125
    case up = 126
    case home = 115
    case end = 119
    case pageDown = 121
    case tab = 48
    case enter = 36
    case space = 49
    case escape = 53
    case f2 = 120
    case digit8 = 28

    var characters: String {
      switch self {
      case .left: "\u{F702}"
      case .right: "\u{F703}"
      case .down: "\u{F701}"
      case .up: "\u{F700}"
      case .home: "\u{F729}"
      case .end: "\u{F72B}"
      case .pageDown: "\u{F72D}"
      case .tab: "\t"
      case .enter: "\r"
      case .space: " "
      case .escape: "\u{1B}"
      case .f2: "\u{F705}"
      case .digit8: "8"
      }
    }

    var flags: NSEvent.ModifierFlags {
      switch self {
      case .left, .right, .down, .up: [.numericPad, .function]
      case .home, .end, .pageDown, .f2: .function
      default: []
      }
    }
  }

  extension TestWindow {
    /// Presses a key in this process, without the keyboard of the Mac.
    func press(_ key: TestKey, _ flags: NSEvent.ModifierFlags = []) {
      let event = NSEvent.keyEvent(
        with: .keyDown, location: .zero, modifierFlags: key.flags.union(flags),
        timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: windowNumber, context: nil,
        characters: key.characters, charactersIgnoringModifiers: key.characters, isARepeat: false,
        keyCode: key.rawValue)
      guard let event else { return }
      // The app asks for shortcuts first.
      if key == .escape || key == .enter, performKeyEquivalent(with: event) { return }
      sendEvent(event)
    }

    /// The scroll views of the content, from the outside.
    var scrollViews: [NSScrollView] {
      func find(_ view: NSView) -> [NSScrollView] {
        (view as? NSScrollView).map { [$0] } ?? [] + view.subviews.flatMap(find)
      }
      return contentView.map(find) ?? []
    }
  }
#endif
