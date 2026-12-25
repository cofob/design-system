import XCTest

/// The parts above a page. Escape closes each one, and the focus goes back to the control that opened it.
@MainActor
final class OverlayUITests: GalleryTestCase {
  func testPopoverAudit() throws { try audit("Popover") }
  func testTooltipAudit() throws { try audit("Tooltip") }
  func testDialogAudit() throws { try audit("Dialog") }
  func testConfirmDialogAudit() throws { try audit("ConfirmDialog") }
  func testDrawerAudit() throws { try audit("Drawer") }
  func testDropdownMenuAudit() throws { try audit("DropdownMenu") }
  func testContextMenuAudit() throws { try audit("ContextMenu") }
  func testCommandPaletteAudit() throws { try audit("CommandPalette") }

  /// Opens with the keyboard, closes with Escape, and finds the focus on the button again.
  private func escape(
    _ page: String, button: String, style: String = "cofob", content: XCUIElement,
    in query: XCUIElementQuery? = nil
  ) throws {
    try requireKeyboardNavigation()
    open(page, style: style)
    XCTAssertTrue(reaches(button, in: query ?? app.buttons), button)
    press(.space)
    XCTAssertTrue(content.waitForExistence(timeout: 5), button)
    press(.escape)
    XCTAssertTrue(content.waitForNonExistence(timeout: 5), button)
    let focused = (query ?? app.buttons).matching(
      NSPredicate(format: "label == %@ AND hasKeyboardFocus == true", button))
    XCTAssertTrue(focused.firstMatch.waitForExistence(timeout: 5), button)
  }

  func testPopoverKeyboard() throws {
    try escape("Popover", button: "Storage details", content: app.popovers.firstMatch)
  }

  func testDialogKeyboard() throws {
    for style in ["cofob", "system"] {
      try escape("Dialog", button: "Delete project", style: style, content: app.sheets.firstMatch)
    }
  }

  func testConfirmDialogKeyboard() throws {
    try escape("ConfirmDialog", button: "Publish", content: app.sheets.firstMatch)
  }

  func testDrawerKeyboard() throws {
    try escape("Drawer", button: "Show history", content: text("Mira changed the title at 09:41."))
  }

  func testCommandPaletteKeyboard() throws {
    try escape("CommandPalette", button: "Go to page", content: app.sheets.firstMatch)
  }

  func testDropdownMenuKeyboard() throws {
    try escape(
      "DropdownMenu", button: "Note actions", content: app.menuItems["Duplicate"], in: app.menuButtons)
  }

  func testPopoverButton() {
    open("Popover", style: "cofob")
    app.buttons["Share"].click()
    XCTAssertTrue(text("Open").waitForExistence(timeout: 5))
    app.popovers.buttons["Copy link"].click()
    XCTAssertTrue(text("Closed").waitForExistence(timeout: 5))
  }

  /// Return in the field saves the name. The tests type only digits, because the keyboard layout of the Mac can be another.
  func testDialogForm() {
    open("Dialog", style: "cofob")
    app.buttons["Rename"].click()
    let field = app.sheets.textFields["Name"].firstMatch
    XCTAssertTrue(field.waitForExistence(timeout: 5))
    field.doubleClick()
    app.typeText("7\r")
    XCTAssertTrue(app.sheets.firstMatch.waitForNonExistence(timeout: 5))
    XCTAssertFalse(text("Name: Field notes").exists)
  }

  func testDialogFromAMenu() {
    open("Dialog", style: "cofob")
    let menu = app.menuButtons["File actions"].firstMatch
    while !menu.isHittable { app.scrollViews.element(boundBy: 1).scroll(byDeltaX: 0, deltaY: -200) }
    menu.click()
    app.menuItems["Show details"].firstMatch.click()
    XCTAssertTrue(text("report.pdf, 1.2 MB").waitForExistence(timeout: 5))
    app.sheets.buttons["Close"].firstMatch.click()
    XCTAssertTrue(app.sheets.firstMatch.waitForNonExistence(timeout: 5))
  }

  func testConfirmDialog() {
    open("ConfirmDialog", style: "cofob")
    app.buttons["Publish"].click()
    app.sheets.buttons["Publish"].firstMatch.click()
    XCTAssertTrue(text("Published").waitForExistence(timeout: 5))

    app.buttons["Transfer project"].click()
    app.sheets.buttons["Transfer"].firstMatch.click()
    XCTAssertTrue(text("The new owner has no account.").waitForExistence(timeout: 5))
    app.sheets.buttons["Cancel"].firstMatch.click()
    XCTAssertTrue(app.sheets.firstMatch.waitForNonExistence(timeout: 5))
  }

  func testDrawer() {
    open("Drawer", style: "cofob")
    app.buttons["Open cart"].click()
    XCTAssertTrue(text("Opened: 1").waitForExistence(timeout: 5))
    app.buttons["Close cart"].click()
    XCTAssertTrue(text("The cart is empty.").waitForNonExistence(timeout: 5))
  }

  func testDropdownMenu() {
    open("DropdownMenu", style: "cofob")
    app.menuButtons["Note actions"].click()
    app.menuItems["Duplicate"].firstMatch.click()
    XCTAssertTrue(text("Duplicate").waitForExistence(timeout: 5))
    app.menuButtons["View"].click()
    app.menuItems["Comfortable"].firstMatch.click()
    XCTAssertTrue(text("Density: Comfortable").waitForExistence(timeout: 5))
  }

  /// The menu has the items of the row below the pointer.
  func testContextMenu() {
    open("ContextMenu", style: "cofob")
    text("budget.csv").rightClick()
    XCTAssertFalse(app.menuItems["Delete"].firstMatch.isEnabled)
    app.menuItems["Download budget.csv"].firstMatch.click()
    XCTAssertTrue(text("Download: budget.csv").waitForExistence(timeout: 5))
  }

  func testCommandPalette() {
    open("CommandPalette", style: "cofob")
    app.buttons["Go to page"].click()
    XCTAssertTrue(app.sheets.firstMatch.waitForExistence(timeout: 5))
    press(.downArrow)
    press(.return)
    XCTAssertTrue(text("Page: Installation").waitForExistence(timeout: 5))
  }

  /// Escape in a nested page goes back one page.
  func testCommandPalettePages() {
    open("CommandPalette", style: "cofob")
    let button = app.buttons["Preferences"]
    while !button.isHittable { app.scrollViews.element(boundBy: 1).scroll(byDeltaX: 0, deltaY: -200) }
    button.click()
    let nested = app.sheets.buttons["All commands"]
    XCTAssertTrue(app.sheets.firstMatch.waitForExistence(timeout: 5))
    press(.return)
    XCTAssertTrue(nested.waitForExistence(timeout: 5))
    press(.escape)
    XCTAssertTrue(nested.waitForNonExistence(timeout: 5))
    XCTAssertTrue(app.sheets.firstMatch.exists)
    press(.escape)
    XCTAssertTrue(app.sheets.firstMatch.waitForNonExistence(timeout: 5))
  }

  func testCommandPaletteSearch() {
    open("CommandPalette", style: "cofob")
    app.buttons["Go to page"].click()
    XCTAssertTrue(app.sheets.firstMatch.waitForExistence(timeout: 5))
    app.typeText("7")
    XCTAssertTrue(text("No results found").waitForExistence(timeout: 5))
  }
}
