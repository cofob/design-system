import XCTest

/// The parts of a window.
@MainActor
final class ShellUITests: GalleryTestCase {
  func testPanelAudit() throws { try audit("Panel") }
  func testStatusBarAudit() throws { try audit("StatusBar") }
  func testActionBarAudit() throws { try audit("ActionBar") }
  func testSplitterAudit() throws { try audit("Splitter") }
  func testSidebarAudit() throws { try audit("Sidebar") }
  func testNavbarAudit() throws { try audit("Navbar") }
  func testMenuBarAudit() throws { try audit("MenuBar") }

  /// The line changes the saved value, and a button restores the first sizes.
  func testSplitter() {
    open("Splitter", style: "cofob")
    let chats = app.groups["Chats"].firstMatch
    XCTAssertTrue(chats.waitForExistence(timeout: 5))
    while !app.buttons["Reset sizes"].isHittable {
      app.scrollViews.element(boundBy: 1).scroll(byDeltaX: 0, deltaY: -200)
    }
    XCTAssertEqual(chats.frame.width, 160, accuracy: 1)
    let line = chats.coordinate(withNormalizedOffset: CGVector(dx: 1, dy: 0.5))
    line.press(forDuration: 0.1, thenDragTo: line.withOffset(CGVector(dx: 60, dy: 0)))
    XCTAssertEqual(chats.frame.width, 220, accuracy: 4)
    app.buttons["Reset sizes"].click()
    let restored = NSPredicate { _, _ in abs(chats.frame.width - 160) <= 1 }
    expectation(for: restored, evaluatedWith: nil)
    waitForExpectations(timeout: 5)
  }

  func testPanelSearch() {
    open("Panel", style: "cofob")
    let field = app.textFields["Search pages"].firstMatch
    field.click()
    app.typeText("7")
    XCTAssertTrue(text("0 pages").waitForExistence(timeout: 5))
  }

  /// The arrow keys move the selection of the stock list.
  func testSidebarKeyboard() {
    open("Sidebar", style: "cofob")
    let list = app.outlines["Documentation"].firstMatch
    XCTAssertTrue(list.waitForExistence(timeout: 5))
    list.staticTexts["Themes"].click()
    press(.downArrow)
    let forms = list.outlineRows.containing(NSPredicate(format: "value == 'Forms'")).firstMatch
    expectation(for: NSPredicate(format: "isSelected == true"), evaluatedWith: forms)
    waitForExpectations(timeout: 5)
  }

  func testNavbar() {
    open("Navbar", style: "cofob")
    app.toolbars.radioButtons["About"].firstMatch.click()
    XCTAssertTrue(
      text("The links are in the toolbar. Current page: About").waitForExistence(timeout: 5))
  }

  func testMenuBar() {
    open("MenuBar", style: "cofob")
    let menu = app.menuBars.menuBarItems["Drawing"]
    menu.click()
    app.menuBars.menuItems["Grid"].click()
    XCTAssertTrue(text("Grid: off").waitForExistence(timeout: 5))
    menu.click()
    app.menuBars.menuItems["Export"].hover()
    app.menuBars.menuItems["SVG"].click()
    XCTAssertTrue(text("Last command: SVG").waitForExistence(timeout: 5))
  }
}
