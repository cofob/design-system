import XCTest

@MainActor
final class GalleryUITests: XCTestCase {
  private let app = XCUIApplication()

  override func tearDown() async throws { app.terminate() }

  /// Without a page the sidebar works. An argument replaces the selection.
  private func open(_ page: String?, style: String) {
    app.launchArguments = ["-style", style, "-colorMode", "light", "-density", "compact"]
    if let page { app.launchArguments += ["-page", page] }
    app.launch()
    XCTAssertTrue(app.windows.firstMatch.waitForExistence(timeout: 10))
  }

  /// Tab stops at buttons only with this setting of the Mac, also at stock buttons. A test cannot turn it on
  /// for one app, and it must not change the settings of the person. CI turns it on.
  private func requireKeyboardNavigation() throws {
    try XCTSkipUnless(
      NSApplication.shared.isFullKeyboardAccessEnabled,
      "Turn on Keyboard navigation in System Settings > Keyboard.")
  }

  /// Moves with Tab and presses Space at each stop until the condition is true.
  private func pressesWithTheKeyboard(until condition: () -> Bool) -> Bool {
    for _ in 0..<40 {
      app.typeKey(.tab, modifierFlags: [])
      app.typeKey(.space, modifierFlags: [])
      if condition() { return true }
      app.typeKey(.escape, modifierFlags: [])
    }
    return false
  }

  /// The window of the gallery is the example of AppShell.
  func testSidebar() {
    for style in ["cofob", "system"] {
      open(nil, style: style)
      let text = app.scrollViews.element(boundBy: 1).staticTexts["The menu keeps keyboard focus."]
      app.outlines.staticTexts["Button"].firstMatch.click()
      XCTAssertTrue(text.waitForNonExistence(timeout: 5))
      app.outlines.staticTexts["Text"].firstMatch.click()
      XCTAssertTrue(text.waitForExistence(timeout: 5))
    }
  }

  private func checkButton(_ style: String) throws {
    try requireKeyboardNavigation()
    open("Button", style: style)
    let loading = app.buttons.matching(NSPredicate(format: "label == 'Upload' AND value == 'Loading'"))
    XCTAssertTrue(pressesWithTheKeyboard { loading.count > 0 })
  }

  func testButtonKeyboardCofob() throws { try checkButton("cofob") }
  func testButtonKeyboardSystem() throws { try checkButton("system") }

  private func checkSwitch(_ style: String) throws {
    try requireKeyboardNavigation()
    open("Switch", style: style)
    // The Mac reports a view with the toggle trait as a check box.
    let toggle = style == "cofob" ? app.checkBoxes.firstMatch : app.switches.firstMatch
    XCTAssertTrue(toggle.waitForExistence(timeout: 5))
    let before = "\(toggle.value ?? "")"
    XCTAssertTrue(pressesWithTheKeyboard { "\(toggle.value ?? "")" != before })
  }

  func testSwitchKeyboardCofob() throws { try checkSwitch("cofob") }
  func testSwitchKeyboardSystem() throws { try checkSwitch("system") }

  /// Tab stops at text fields with every setting. With Keyboard navigation it also stops at the sidebar and the
  /// toolbar. Every keyboard layout has the digit.
  private func checkTextField(_ style: String) {
    open("TextField", style: style)
    let field = app.textFields["Name"].firstMatch
    XCTAssertTrue(field.waitForExistence(timeout: 5))
    for _ in 0..<40 {
      app.typeKey(.tab, modifierFlags: [])
      app.typeText("7")
      if field.value as? String == "7" { break }
    }
    XCTAssertEqual(field.value as? String, "7")
  }

  func testTextFieldKeyboardCofob() { checkTextField("cofob") }
  func testTextFieldKeyboardSystem() { checkTextField("system") }

  private func audit(_ page: String, prepare: () -> Void = {}) throws {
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
        if let element = issue.element, Self.isStockIssue(issue.auditType, of: element.elementType) {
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

  /// The stock `Slider`, `Menu`, and a link inside a `Text` have these issues alone in a window too.
  private static func isStockIssue(_ type: XCUIAccessibilityAuditType, of element: XCUIElement.ElementType)
    -> Bool
  {
    switch element {
    case .valueIndicator: type == .sufficientElementDescription
    case .menuButton, .link: type == .action
    default: false
    }
  }

  private var hasFocusedTextField: Bool {
    app.textFields.matching(NSPredicate(format: "hasKeyboardFocus == true")).count > 0
  }

  func testThemeToggleKeyboard() throws {
    try requireKeyboardNavigation()
    open("ThemeToggle", style: "cofob")
    let before = values(of: app.buttons.matching(identifier: "Theme"))
    XCTAssertTrue(pressesWithTheKeyboard { values(of: app.buttons.matching(identifier: "Theme")) != before })
  }

  private func values(of query: XCUIElementQuery) -> [String] {
    query.allElementsBoundByIndex.map { "\($0.value ?? "")" }
  }

  private var openedLinks: Int {
    app.staticTexts.matching(NSPredicate(format: "value BEGINSWITH 'Opened'")).count
  }

  func testLink() {
    open("Link", style: "cofob")
    app.links["WCAG 2.2"].firstMatch.click()
    XCTAssertEqual(openedLinks, 1)
  }

  func testLinkKeyboard() throws {
    try requireKeyboardNavigation()
    open("Link", style: "cofob")
    XCTAssertTrue(pressesWithTheKeyboard { openedLinks > 0 })
  }

  func testIconButtonKeyboard() throws {
    for style in ["cofob", "system"] {
      try requireKeyboardNavigation()
      open("IconButton", style: style)
      let loading = app.buttons.matching(NSPredicate(format: "label == 'Refresh' AND value == 'Loading'"))
      XCTAssertTrue(pressesWithTheKeyboard { loading.count > 0 })
    }
  }

  func testButtonGroupKeyboard() throws {
    try requireKeyboardNavigation()
    open("ButtonGroup", style: "cofob")
    let board = app.checkBoxes["Board"].firstMatch
    XCTAssertTrue(pressesWithTheKeyboard { "\(board.value ?? "")" == "1" })
  }

  func testToggleGroupKeyboard() throws {
    try requireKeyboardNavigation()
    open("ToggleGroup", style: "cofob")
    let today = app.checkBoxes["Today"].firstMatch
    let month = app.checkBoxes["This month"].firstMatch
    XCTAssertTrue(pressesWithTheKeyboard { "\(today.value ?? "")" == "1" })
    app.typeKey(.end, modifierFlags: [])
    app.typeKey(.space, modifierFlags: [])
    XCTAssertEqual("\(month.value ?? "")", "1")
  }

  func testSegmentedControlKeyboard() throws {
    try requireKeyboardNavigation()
    for style in ["cofob", "system"] {
      open("SegmentedControl", style: style)
      // The first control has the options List, Board, and Calendar.
      let board = style == "cofob" ? app.buttons["Board"].firstMatch : app.radioButtons["Board"].firstMatch
      XCTAssertTrue(
        movesWithTheKeyboard { style == "cofob" ? board.isSelected : "\(board.value ?? "")" == "1" })
    }
  }

  func testSliderKeyboard() throws {
    try requireKeyboardNavigation()
    for style in ["cofob", "system"] {
      open("Slider", style: style)
      let slider = app.sliders["Image quality"].firstMatch
      let before = "\(slider.value ?? "")"
      XCTAssertTrue(movesWithTheKeyboard { "\(slider.value ?? "")" != before })
    }
  }

  /// Moves with Tab and presses the right arrow key at each stop until the condition is true.
  private func movesWithTheKeyboard(until condition: () -> Bool) -> Bool {
    for _ in 0..<40 {
      app.typeKey(.tab, modifierFlags: [])
      app.typeKey(.rightArrow, modifierFlags: [])
      if condition() { return true }
    }
    return false
  }

  func testNumberFieldKeyboard() {
    for style in ["cofob", "system"] {
      open("NumberField", style: style)
      let port = app.textFields["Port"].firstMatch
      port.click()
      port.typeKey(.upArrow, modifierFlags: [])
      XCTAssertEqual(port.value as? String, "8081")
      port.typeKey(.downArrow, modifierFlags: .shift)
      XCTAssertEqual(port.value as? String, "8071")
      port.doubleClick()
      port.typeText("7\r")
      XCTAssertEqual(port.value as? String, "1024")
    }
  }

  func testNumberFieldDrag() {
    open("NumberField", style: "cofob")
    let blur = app.textFields["Blur, px"].firstMatch
    XCTAssertTrue(blur.waitForExistence(timeout: 5))
    while !blur.isHittable { app.scrollViews.element(boundBy: 1).scroll(byDeltaX: 0, deltaY: -200) }
    // The label is above the minus button.
    let label = blur.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: -30, dy: -20))
    label.click(forDuration: 0.1, thenDragTo: label.withOffset(CGVector(dx: 60, dy: 0)))
    XCTAssertGreaterThan(Int(blur.value as? String ?? "") ?? 0, 20)
  }

  func testButtonAudit() throws { try audit("Button") }
  func testSwitchAudit() throws { try audit("Switch") }
  func testTextFieldAudit() throws { try audit("TextField") }
  func testThemeProviderAudit() throws { try audit("ThemeProvider") }
  func testThemeToggleAudit() throws { try audit("ThemeToggle") }
  func testHeadingAudit() throws { try audit("Heading") }
  func testTextAudit() throws { try audit("Text") }
  func testLinkAudit() throws { try audit("Link") }
  func testCodeAudit() throws { try audit("Code") }
  func testHighlightAudit() throws { try audit("Highlight") }
  func testBlueLineAudit() throws { try audit("BlueLine") }
  func testContainerAudit() throws { try audit("Container") }
  func testSectionAudit() throws { try audit("Section") }
  func testStackAudit() throws { try audit("Stack") }
  func testInlineAudit() throws { try audit("Inline") }
  func testGridAudit() throws { try audit("Grid") }
  func testSplitAudit() throws { try audit("Split") }
  func testSeparatorAudit() throws { try audit("Separator") }
  func testIconButtonAudit() throws { try audit("IconButton") }
  func testButtonGroupAudit() throws { try audit("ButtonGroup") }
  func testCopyButtonAudit() throws { try audit("CopyButton") }
  func testSpinnerAudit() throws { try audit("Spinner") }
  func testSegmentedControlAudit() throws { try audit("SegmentedControl") }
  func testToggleGroupAudit() throws { try audit("ToggleGroup") }
  func testSliderAudit() throws { try audit("Slider") }
  func testNumberFieldAudit() throws { try audit("NumberField") }
  func testFocusedTextFieldAudit() throws {
    try audit("TextField") { app.textFields["Name"].firstMatch.click() }
  }
}
