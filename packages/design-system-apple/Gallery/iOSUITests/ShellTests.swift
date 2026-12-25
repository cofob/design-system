import XCTest

/// The gallery itself is the example of `AppShell`: a stock `NavigationSplitView` with the theme.
@MainActor
final class ShellTests: XCTestCase {
  func testNavigation() throws {
    let app = XCUIApplication()
    app.launch()
    defer { app.terminate() }
    for page in ["Heading", "ThemeToggle"] {
      openList(in: app)
      app.cells.staticTexts[page].firstMatch.tap()
      XCTAssertTrue(app.navigationBars[page].waitForExistence(timeout: 5), page)
    }
    XCTAssertGreaterThanOrEqual(app.buttons["Theme"].firstMatch.frame.height, 36)
    openList(in: app)
    try app.performAccessibilityAudit(for: [.dynamicType, .textClipped, .hitRegion, .elementDetection])
  }

  /// An iPhone shows the list in place of the page. An iPad can hide it.
  private func openList(in app: XCUIApplication) {
    let row = app.cells.staticTexts["Heading"].firstMatch
    if !row.waitForExistence(timeout: 2) || !row.isHittable {
      app.navigationBars.buttons.firstMatch.tap()
      XCTAssertTrue(row.waitForExistence(timeout: 5))
    }
  }
}
