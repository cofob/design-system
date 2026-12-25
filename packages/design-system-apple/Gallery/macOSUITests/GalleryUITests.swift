import XCTest

@MainActor
final class GalleryUITests: XCTestCase {
  private let app = XCUIApplication()

  override func tearDown() async throws { app.terminate() }

  private func open(_ page: String, style: String) {
    app.launchArguments = ["-page", page, "-style", style, "-colorMode", "light", "-density", "compact"]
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

  private var hasFocusedTextField: Bool {
    app.textFields.matching(NSPredicate(format: "hasKeyboardFocus == true")).count > 0
  }

  func testButtonAudit() throws { try audit("Button") }
  func testSwitchAudit() throws { try audit("Switch") }
  func testTextFieldAudit() throws { try audit("TextField") }
  func testFocusedTextFieldAudit() throws {
    try audit("TextField") { app.textFields["Name"].firstMatch.click() }
  }
}
