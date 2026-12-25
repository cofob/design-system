import XCTest

/// Opens the pages of the gallery and checks them.
@MainActor
class GalleryTestCase: XCTestCase {
  let app = XCUIApplication()

  /// XCTest looks for the screen of a click, and that aborts the test runner if it has no connection to the window server.
  override func setUp() async throws { _ = NSApplication.shared }

  override func tearDown() async throws { app.terminate() }

  /// Without a page the sidebar works. An argument replaces the selection.
  func open(_ page: String?, style: String, colorMode: String? = "light") {
    app.launchArguments = ["-style", style, "-density", "compact"]
    if let colorMode { app.launchArguments += ["-colorMode", colorMode] }
    if let page { app.launchArguments += ["-page", page] }
    app.launch()
    XCTAssertTrue(app.windows.firstMatch.waitForExistence(timeout: 10))
  }

  /// Tab stops at buttons only with this setting of the Mac, also at stock buttons. A test cannot turn it on
  /// for one app, and it must not change the settings of the person. CI turns it on.
  func requireKeyboardNavigation() throws {
    try XCTSkipUnless(
      NSApplication.shared.isFullKeyboardAccessEnabled,
      "Turn on Keyboard navigation in System Settings > Keyboard.")
  }

  /// Moves with Tab until an element with the label has the focus. It presses no other key, because a key can
  /// open the menu of the toolbar or change another control. With Keyboard navigation the first control can have
  /// the focus before the first Tab.
  func reaches(_ label: String, in query: XCUIElementQuery) -> Bool {
    let focused = query.matching(NSPredicate(format: "label == %@ AND hasKeyboardFocus == true", label))
    for _ in 0..<40 {
      if focused.count > 0 { return true }
      app.typeKey(.tab, modifierFlags: [])
    }
    return false
  }

  /// A stock text has its characters as the value.
  func text(_ value: String) -> XCUIElement {
    app.staticTexts.matching(NSPredicate(format: "value == %@", value)).firstMatch
  }

  func press(_ key: XCUIKeyboardKey) { app.typeKey(key, modifierFlags: []) }

  func hasValue(_ value: String, _ element: XCUIElement) -> Bool { "\(element.value ?? "")" == value }

  func audit(_ page: String, prepare: () -> Void = {}) throws {
    for style in ["cofob", "system"] {
      open(page, style: style)
      prepare()
      let content = app.scrollViews.element(boundBy: 1).frame
      var allowedMismatches = hasFocusedTextField ? 1 : 0
      // ThemeTests check the contrast. The audit measures smoothed text and depends on the screen.
      try app.performAccessibilityAudit(for: .all.subtracting(.contrast)) { issue in
        // The editor of a focused text field is not a child of the field. A stock `TextField` alone in a window
        // has the same issue, without an element. All other mismatches fail.
        if issue.auditType == .parentChild, issue.element == nil, allowedMismatches > 0 {
          allowedMismatches -= 1
          return true
        }
        if let element = issue.element, self.isStockIssue(issue.auditType, of: element, page: page) {
          return true
        }
        // Ignores the split view, the sidebar, and the toolbar of the gallery.
        if let element = issue.element,
          element.elementType == .group || !content.contains(element.frame)
        {
          return true
        }
        print("NOTE \(page) \(style): \(issue.detailedDescription)", issue.element?.debugDescription ?? "")
        return false
      }
    }
  }

  enum Press {
    /// Opens the address with this path.
    case link(path: String)
    /// Opens a menu with this item.
    case menu(item: String)
    /// Opens a list with this option.
    case picker(option: String)
  }

  /// A stock `Menu`, a stock `Picker`, and a link inside a `Text` tell the audit that they have no action, also alone in a window.
  /// The audit ignores only the elements in this list. `testStockPresses` proves that a press works for each one.
  static let stockPresses: [String: [String: Press]] = [
    "Link": ["installation guide": .link(path: "/installation/")],
    "ButtonGroup": ["More": .menu(item: "Schedule")],
    "FieldLayout": ["Room type": .picker(option: "Storage"), "Language": .picker(option: "German")],
    "Dialog": ["File actions": .menu(item: "Show details")],
    "DropdownMenu": [
      "Note actions": .menu(item: "Duplicate"), "Project actions": .menu(item: "View history"),
      "File": .menu(item: "Download"), "Columns": .menu(item: "Owner"), "View": .menu(item: "Comfortable"),
      "Share": .menu(item: "Print"), "Small": .menu(item: "Board"), "Medium": .menu(item: "Board"),
      "Large": .menu(item: "Board"), "Actions for report.pdf": .menu(item: "Rename"),
      "Actions for budget.csv": .menu(item: "Rename"),
    ],
  ]

  func isStockIssue(_ type: XCUIAccessibilityAuditType, of element: XCUIElement, page: String) -> Bool {
    switch element.elementType {
    // The thumb of a stock `Slider`. The slider has the name.
    case .valueIndicator: return type == .sufficientElementDescription
    case .menuButton, .popUpButton, .link:
      let presses = Self.stockPresses[page] ?? [:]
      return type == .action && (presses[element.label] ?? presses[element.title]) != nil
    default: return false
    }
  }

  var hasFocusedTextField: Bool {
    app.textFields.matching(NSPredicate(format: "hasKeyboardFocus == true")).count > 0
  }

  func values(of query: XCUIElementQuery) -> [String] {
    query.allElementsBoundByIndex.map { "\($0.value ?? "")" }
  }

  var openedLinks: Int {
    app.staticTexts.matching(NSPredicate(format: "value BEGINSWITH 'Opened'")).count
  }
}
