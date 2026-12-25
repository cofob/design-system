#if os(macOS)
  import AppKit
  import SwiftUI

  /// A window outside of the screen for the accessibility tree of a view.
  @MainActor
  final class TestWindow: NSWindow {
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

    func settle() { RunLoop.main.run(until: .now + 0.1) }

    func element(
      _ role: NSAccessibility.Role, subrole: NSAccessibility.Subrole? = nil, label: String? = nil
    ) -> AnyObject? {
      elements(below: contentView as Any).first {
        $0.accessibilityRole?() == role && (subrole == nil || $0.accessibilitySubrole?() == subrole)
          && (label == nil || $0.accessibilityLabel?() == label)
      }
    }

    private func elements(below element: Any) -> [AnyObject] {
      let children = (element as? NSAccessibilityProtocol)?.accessibilityChildren() ?? []
      return [element as AnyObject] + children.flatMap(elements)
    }
  }
#endif
