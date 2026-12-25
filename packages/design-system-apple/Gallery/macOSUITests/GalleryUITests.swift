import XCTest

@MainActor
final class GalleryUITests: XCTestCase {
  private let app = XCUIApplication()

  override func tearDown() async throws { app.terminate() }

  /// Without a page the sidebar works. An argument replaces the selection.
  private func open(_ page: String?, style: String, colorMode: String? = "light") {
    app.launchArguments = ["-style", style, "-density", "compact"]
    if let colorMode { app.launchArguments += ["-colorMode", colorMode] }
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

  /// Moves with Tab until an element with the label has the focus. It presses no other key, because a key can
  /// open the menu of the toolbar or change another control. With Keyboard navigation the first control can have
  /// the focus before the first Tab.
  private func reaches(_ label: String, in query: XCUIElementQuery) -> Bool {
    let focused = query.matching(NSPredicate(format: "label == %@ AND hasKeyboardFocus == true", label))
    for _ in 0..<40 {
      if focused.count > 0 { return true }
      app.typeKey(.tab, modifierFlags: [])
    }
    return false
  }

  private func press(_ key: XCUIKeyboardKey) { app.typeKey(key, modifierFlags: []) }

  private func hasValue(_ value: String, _ element: XCUIElement) -> Bool { "\(element.value ?? "")" == value }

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
    XCTAssertTrue(reaches("Upload", in: app.buttons))
    press(.space)
    XCTAssertTrue(loading.count > 0)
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
    XCTAssertTrue(reaches(toggle.label, in: style == "cofob" ? app.checkBoxes : app.switches))
    press(.space)
    XCTAssertNotEqual("\(toggle.value ?? "")", before)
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

  private enum Press {
    /// Opens the address with this path.
    case link(path: String)
    /// Opens a menu with this item.
    case menu(item: String)
    /// Opens a list with this option.
    case picker(option: String)
  }

  /// A stock `Menu`, a stock `Picker`, and a link inside a `Text` tell the audit that they have no action, also alone in a window.
  /// The audit ignores only the elements in this list. `testStockPresses` proves that a press works for each one.
  private static let stockPresses: [String: [String: Press]] = [
    "Link": ["installation guide": .link(path: "/installation/")],
    "ButtonGroup": ["More": .menu(item: "Schedule")],
    "FieldLayout": ["Room type": .picker(option: "Storage"), "Language": .picker(option: "German")],
  ]

  private func isStockIssue(_ type: XCUIAccessibilityAuditType, of element: XCUIElement, page: String) -> Bool
  {
    switch element.elementType {
    // The thumb of a stock `Slider`. The slider has the name.
    case .valueIndicator: return type == .sufficientElementDescription
    case .menuButton, .popUpButton, .link:
      let presses = Self.stockPresses[page] ?? [:]
      return type == .action && (presses[element.label] ?? presses[element.title]) != nil
    default: return false
    }
  }

  func testStockPresses() {
    for (page, presses) in Self.stockPresses {
      for (name, press) in presses {
        for style in ["cofob", "system"] {
          open(page, style: style)
          switch press {
          case .link(let path):
            // The text around the link is above it for the hit test of the accessibility tree.
            app.links[name].firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).click()
            let opened = NSPredicate(format: "value == %@", "Opened \(path)")
            XCTAssertTrue(
              app.staticTexts.matching(opened).firstMatch.waitForExistence(timeout: 5), "\(page) \(name)")
          case .menu(let item):
            app.menuButtons[name].firstMatch.click()
            XCTAssertTrue(app.menuItems[item].waitForExistence(timeout: 5), "\(page) \(name)")
            app.typeKey(.escape, modifierFlags: [])
          case .picker(let option):
            app.popUpButtons[name].firstMatch.click()
            XCTAssertTrue(app.menuItems[option].waitForExistence(timeout: 5), "\(page) \(name)")
            app.typeKey(.escape, modifierFlags: [])
          }
        }
      }
    }
  }

  private var hasFocusedTextField: Bool {
    app.textFields.matching(NSPredicate(format: "hasKeyboardFocus == true")).count > 0
  }

  /// The page changes the color mode of the app. A launch argument would replace each new value.
  private func checkThemeToggle(_ change: () -> Void) {
    open("ThemeToggle", style: "cofob", colorMode: nil)
    let toggle = app.buttons["Theme"].firstMatch
    var modes: [String] = []
    for _ in 0..<3 {
      change()
      modes.append("\(toggle.value ?? "")")
    }
    XCTAssertEqual(Set(modes), ["System", "Light", "Dark"])
  }

  func testThemeToggle() { checkThemeToggle { app.buttons["Theme"].firstMatch.click() } }

  func testThemeToggleKeyboard() throws {
    try requireKeyboardNavigation()
    checkThemeToggle {
      XCTAssertTrue(reaches("Theme", in: app.buttons))
      press(.space)
    }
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
    XCTAssertTrue(reaches("WCAG 2.2", in: app.links))
    press(.space)
    XCTAssertEqual(openedLinks, 1)
  }

  /// The clipboard belongs to the person at the Mac. CI sets the variable.
  private func requireClipboard() throws {
    try XCTSkipUnless(
      ProcessInfo.processInfo.environment["CLIPBOARD_TESTS"] == "1", "Set TEST_RUNNER_CLIPBOARD_TESTS=1.")
  }

  /// Copies on one page and pastes into a field of another page.
  private func checkCopy(_ page: String, copied: String, value: String, copy: () -> Void) {
    open(nil, style: "cofob")
    app.outlines.staticTexts[page].firstMatch.click()
    XCTAssertTrue(app.windows[page].waitForExistence(timeout: 5))
    copy()
    XCTAssertTrue(app.buttons[copied].firstMatch.waitForExistence(timeout: 2))
    app.outlines.staticTexts["TextField"].firstMatch.click()
    let field = app.textFields["Name"].firstMatch
    XCTAssertTrue(field.waitForExistence(timeout: 5))
    field.click()
    app.menuBars.menuBarItems["Edit"].click()
    app.menuBars.menuItems["Paste"].click()
    XCTAssertEqual(field.value as? String, value)
  }

  func testCopyButton() throws {
    try requireClipboard()
    checkCopy("CopyButton", copied: "Copied", value: "npm install") {
      app.buttons["Copy"].firstMatch.click()
    }
  }

  func testCode() throws {
    try requireClipboard()
    checkCopy("Code", copied: "npm ci, Copied", value: "npm ci") {
      app.buttons["npm ci, Copy"].firstMatch.click()
    }
    checkCopy("Code", copied: "Copied", value: "npm run build") { app.buttons["Copy"].firstMatch.click() }
  }

  func testCopyKeyboard() throws {
    try requireClipboard()
    try requireKeyboardNavigation()
    for (page, prefix) in [("CopyButton", ""), ("Code", "npm ci, "), ("Code", "")] {
      open(page, style: "cofob")
      XCTAssertTrue(reaches(prefix + "Copy", in: app.buttons), page)
      press(.space)
      XCTAssertTrue(app.buttons[prefix + "Copied"].firstMatch.waitForExistence(timeout: 2), page)
    }
  }

  func testIconButtonKeyboard() throws {
    for style in ["cofob", "system"] {
      try requireKeyboardNavigation()
      open("IconButton", style: style)
      let loading = app.buttons.matching(NSPredicate(format: "label == 'Refresh' AND value == 'Loading'"))
      XCTAssertTrue(reaches("Refresh", in: app.buttons))
      press(.space)
      XCTAssertTrue(loading.count > 0)
    }
  }

  func testButtonGroupKeyboard() throws {
    try requireKeyboardNavigation()
    open("ButtonGroup", style: "cofob")
    let board = app.checkBoxes["Board"].firstMatch
    XCTAssertTrue(reaches("Board", in: app.checkBoxes))
    press(.space)
    XCTAssertTrue(hasValue("1", board))
  }

  func testToggleGroupKeyboard() throws {
    try requireKeyboardNavigation()
    open("ToggleGroup", style: "cofob")
    let today = app.checkBoxes["Today"].firstMatch
    let month = app.checkBoxes["This month"].firstMatch
    XCTAssertTrue(reaches("Today", in: app.checkBoxes))
    press(.space)
    XCTAssertTrue(hasValue("1", today))
    press(.end)
    press(.space)
    XCTAssertTrue(hasValue("1", month))
  }

  func testSegmentedControlKeyboard() throws {
    try requireKeyboardNavigation()
    for style in ["cofob", "system"] {
      open("SegmentedControl", style: style)
      // The first control has the options List, Board, and Calendar.
      let board = style == "cofob" ? app.buttons["Board"].firstMatch : app.radioButtons["Board"].firstMatch
      XCTAssertTrue(reaches("List", in: style == "cofob" ? app.buttons : app.radioButtons), style)
      press(.rightArrow)
      // The arrow moves only the focus of the stock control.
      if style == "system" { press(.space) }
      XCTAssertTrue(style == "cofob" ? board.isSelected : hasValue("1", board), style)
    }
  }

  func testSliderKeyboard() throws {
    try requireKeyboardNavigation()
    for style in ["cofob", "system"] {
      open("Slider", style: style)
      let slider = app.sliders["Image quality"].firstMatch
      let before = "\(slider.value ?? "")"
      XCTAssertTrue(reaches("Image quality", in: app.sliders), style)
      press(.rightArrow)
      XCTAssertNotEqual("\(slider.value ?? "")", before, style)
    }
  }

  private func checkCheckBox(_ page: String, _ name: String) throws {
    try requireKeyboardNavigation()
    for style in ["cofob", "system"] {
      open(page, style: style)
      let box = app.checkBoxes[name].firstMatch
      let before = "\(box.value ?? "")"
      XCTAssertTrue(reaches(name, in: app.checkBoxes), style)
      press(.space)
      XCTAssertNotEqual("\(box.value ?? "")", before, style)
    }
  }

  func testCheckboxKeyboard() throws { try checkCheckBox("Checkbox", "Include archived notes") }
  func testCheckboxGroupKeyboard() throws { try checkCheckBox("CheckboxGroup", "Push") }

  /// The group is one stop. An arrow key selects the next choice. The stock group has the focus, not its choice.
  private func checkRadio(_ page: String, from first: String, _ arrow: XCUIKeyboardKey, to second: String)
    throws
  {
    try requireKeyboardNavigation()
    for style in ["cofob", "system"] {
      open(page, style: style)
      let isStock = style == "system"
      let radio = (isStock ? app.radioButtons : app.buttons)
        .matching(NSPredicate(format: "label BEGINSWITH %@", second)).firstMatch
      XCTAssertTrue(reaches(isStock ? "" : first, in: isStock ? app.groups : app.buttons), style)
      press(arrow)
      XCTAssertTrue(style == "cofob" ? radio.isSelected : hasValue("1", radio), style)
    }
  }

  func testRadioKeyboard() throws { try checkRadio("Radio", from: "CSV", .downArrow, to: "JSON") }
  func testRadioGroupKeyboard() throws { try checkRadio("RadioGroup", from: "Pro", .upArrow, to: "Starter") }

  /// A link in the label opens without a change of the checkbox, and the rest of the label changes it.
  func testCheckboxLabel() {
    for style in ["cofob", "system"] {
      open("Checkbox", style: style)
      let box = app.checkBoxes.matching(NSPredicate(format: "label CONTAINS 'terms of use'")).firstMatch
      XCTAssertTrue(box.waitForExistence(timeout: 5))
      box.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: 0.5)).click()
      XCTAssertEqual(openedLinks, 1, style)
      XCTAssertEqual("\(box.value ?? "")", "0", style)
      box.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.5)).click()
      XCTAssertEqual("\(box.value ?? "")", "1", style)
    }
  }

  func testFormKeyboard() {
    for style in ["cofob", "system"] {
      open("FieldList", style: style)
      let field = app.groups["Guests"].textFields["Name"].firstMatch
      XCTAssertTrue(field.waitForExistence(timeout: 5))
      field.click()
      app.typeText("\r")
      let sent = app.staticTexts.matching(NSPredicate(format: "value == 'Sent: Mira'")).firstMatch
      XCTAssertTrue(sent.waitForExistence(timeout: 5), style)
    }
  }

  /// A new row has the focus.
  func testFieldList() {
    for style in ["cofob", "system"] {
      open("FieldList", style: style)
      app.buttons["Add link"].click()
      let field = app.groups["Link 3"].textFields["Name"]
      XCTAssertTrue(field.waitForExistence(timeout: 5), style)
      let focused = NSPredicate(format: "hasKeyboardFocus == true")
      expectation(for: focused, evaluatedWith: field)
      waitForExpectations(timeout: 5)
      app.typeText("7")
      XCTAssertEqual(field.value as? String, "7", style)
    }
  }

  func testFieldListKeyboard() throws {
    try requireKeyboardNavigation()
    open("FieldList", style: "cofob")
    let row = app.groups["Link 2"].firstMatch
    XCTAssertTrue(row.waitForExistence(timeout: 5))
    XCTAssertTrue(reaches("Remove Link 2", in: app.buttons))
    press(.space)
    XCTAssertTrue(row.waitForNonExistence(timeout: 5))
    // The remove button of the row that is left has the focus.
    press(.space)
    XCTAssertTrue(app.groups["Link 1"].waitForNonExistence(timeout: 5))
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
  func testCheckboxAudit() throws { try audit("Checkbox") }
  func testCheckboxGroupAudit() throws { try audit("CheckboxGroup") }
  func testRadioAudit() throws { try audit("Radio") }
  func testRadioGroupAudit() throws { try audit("RadioGroup") }
  func testFieldAudit() throws { try audit("Field") }
  func testFieldRowAudit() throws { try audit("FieldRow") }
  func testFieldsetAudit() throws { try audit("Fieldset") }
  func testFieldLayoutAudit() throws { try audit("FieldLayout") }
  func testFieldListAudit() throws { try audit("FieldList") }
  func testFormAudit() throws { try audit("Form") }
  func testFocusedTextFieldAudit() throws {
    try audit("TextField") { app.textFields["Name"].firstMatch.click() }
  }
}
