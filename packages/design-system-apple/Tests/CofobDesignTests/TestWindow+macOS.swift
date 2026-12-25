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
      let children = (element as AnyObject).accessibilityChildren?() ?? []
      return [element as AnyObject] + children.flatMap(elements)
    }
  }
#endif
