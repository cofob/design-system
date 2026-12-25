import XCTest

/// Opens the pages of the gallery and checks them.
@MainActor
class GalleryTestCase: XCTestCase {
  let app = XCUIApplication()

  /// XCTest looks for the screen of a click, and that aborts the test runner if it has no connection to the window server.
  override func setUp() async throws { _ = NSApplication.shared }

  override func tearDown() async throws { app.terminate() }

  /// Without a page the sidebar is open and works. An argument replaces the selection, and the sidebar is closed.
  func open(_ page: String?, style: String, colorMode: String? = "light") {
    app.launchArguments = ["-style", style, "-density", "compact"]
    if let colorMode { app.launchArguments += ["-colorMode", colorMode] }
    // The Mac remembers a closed sidebar.
    app.launchArguments += page.map { ["-page", $0, "-sidebar", "NO"] } ?? ["-sidebar", "YES"]
    app.launch()
    XCTAssertTrue(app.windows.firstMatch.waitForExistence(timeout: 10))
  }

  /// The scroll view around the examples.
  var page: XCUIElement { app.scrollViews["page"].firstMatch }

  /// Scrolls until the whole element is visible. A lazy list makes the element only then. A window of a small
  /// screen shows only a part of a page.
  func reveal(_ element: XCUIElement, in area: XCUIElement? = nil) {
    let area = area ?? page
    let pointer = area.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.5))
    // A row of a stock list that is not visible exists, but has no size. It can be above the visible rows.
    if !element.exists || element.frame.height == 0 { pointer.scroll(byDeltaX: 0, deltaY: 20_000) }
    // The toolbar covers the top of a scroll view that has the height of the window.
    let top = max(area.frame.minY, app.windows.firstMatch.frame.minY + 52) + 8
    let bottom = area.frame.maxY - 8
    for _ in 0..<40 {
      let frame = element.exists ? element.frame : .zero
      if frame.height == 0 {
        pointer.scroll(byDeltaX: 0, deltaY: -300)
      } else if frame.minY < top {
        pointer.scroll(byDeltaX: 0, deltaY: top - frame.minY + 20)
      } else if frame.maxY > bottom {
        pointer.scroll(byDeltaX: 0, deltaY: bottom - frame.maxY - 20)
      } else {
        return
      }
    }
    XCTFail("\(element) is not visible.")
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
    let focused = focused(label, in: query)
    for _ in 0..<40 {
      if focused.count > 0 { return true }
      app.typeKey(.tab, modifierFlags: [])
    }
    return false
  }

  /// The button of a menu has a title and no label.
  func focused(_ label: String, in query: XCUIElementQuery) -> XCUIElementQuery {
    query.matching(
      NSPredicate(format: "(label == %@ OR title == %@) AND hasKeyboardFocus == true", label, label))
  }

  /// A stock text has its characters as the value, and a heading has them as the label.
  func text(_ value: String) -> XCUIElement {
    app.staticTexts.matching(NSPredicate(format: "value == %@ OR label == %@", value, value)).firstMatch
  }

  func press(_ key: XCUIKeyboardKey) { app.typeKey(key, modifierFlags: []) }

  /// The value changes some time after a press.
  func hasValue(_ value: String, _ element: XCUIElement) -> Bool {
    let predicate = NSPredicate { _, _ in "\(element.value ?? "")" == value }
    let expectation = XCTNSPredicateExpectation(predicate: predicate, object: nil)
    return XCTWaiter.wait(for: [expectation], timeout: 5) == .completed
  }

  func audit(_ page: String, prepare: () -> Void = {}) throws {
    for style in ["cofob", "system"] {
      open(page, style: style)
      prepare()
      let content = self.page.frame
      var allowedMismatches = (hasFocusedTextField ? 1 : 0) + (Self.hiddenTables[page] ?? 0) * 3
      // ThemeTests check the contrast. The audit measures smoothed text and depends on the screen.
      try app.performAccessibilityAudit(for: .all.subtracting(.contrast)) { issue in
        // The editor of a focused text field is not a child of the field. A stock `TextField` alone in a window
        // has the same issue, without an element. The scroll view, the rows, and the header of a table that loads
        // are hidden from assistive apps, and the audit still finds these three. All other mismatches fail.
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

  /// The number of tables that load.
  static let hiddenTables = ["TableSkeleton": 2]

  enum Press {
    /// Opens the address with this path.
    case link(path: String)
    /// The page shows this text after the press.
    case shows(String)
    /// The page scrolls to the link with this name.
    case scrolls(to: String)
    /// Opens a menu with this item.
    case menu(item: String)
    /// Opens a list with this option.
    case picker(option: String)
  }

  /// A stock `Menu`, a stock `Picker`, and a link inside a `Text` tell the audit that they have no action, also alone in a window.
  /// The audit ignores only the elements in this list. `testStockPresses` proves that a press works for each one.
  static let stockPresses: [String: [String: Press]] = [
    "Prose": ["sources": .link(path: "/notes/sources/")],
    "TerminalCodeBlock": ["Open the report": .link(path: "/report")],
    "Markdown": [
      "setup guide": .link(path: ""), "https://design.cofob.dev": .link(path: ""),
      "1": .scrolls(to: "Back to the text"),
      "source": .shows("Opened: https://github.com/cofob/design-system"),
    ],
    "Board": [
      "Move Buy a tent": .menu(item: "Move to Done"), "Move Print the map": .menu(item: "Move to Done"),
      "Move Book the train": .menu(item: "Move to Done"),
      "Move Dark theme": .menu(item: "Move to Released"),
      "Move Faster search": .menu(item: "Move to Released"),
      "Move Offline mode": .menu(item: "Move to Review"),
    ],
    "RichTextEditor": ["Text style": .menu(item: "Heading 2")],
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

  /// The files on the page of the tree. Their names are the text that the person sees.
  static let fileNames = ["App.tsx", "package.json"]

  func isStockIssue(_ type: XCUIAccessibilityAuditType, of element: XCUIElement, page: String) -> Bool {
    switch element.elementType {
    // A stock `LazyVStack` is an element without a name. VoiceOver goes through its rows.
    case .other:
      return ["List", "Log", "Panel"].contains(page) && type == .sufficientElementDescription
        && element.label.isEmpty
    case .staticText:
      // The audit takes the word "heading" in a text of the example for the name of the role.
      let headings = ["Badge": "In a heading", "LatestPostCard": "Eyebrow and heading level"]
      return type == .sufficientElementDescription
        && (page == "Tree" && Self.fileNames.contains(element.label) || headings[page] == element.label)
    // The thumb of a stock `Slider`. The slider has the name.
    case .valueIndicator: return type == .sufficientElementDescription
    // The example shows an address as text. Its author can write a link with words.
    case .link where type == .sufficientElementDescription:
      return page == "Markdown" && element.label == "https://design.cofob.dev"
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
