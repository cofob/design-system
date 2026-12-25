import XCTest

/// The charts, the calendar, the board, the cards of articles, and the table of contents.
@MainActor
final class RecordUITests: GalleryTestCase {
  func testSparklineAudit() throws { try audit("Sparkline") }
  func testLineChartAudit() throws { try audit("LineChart") }
  func testUptimeBarAudit() throws { try audit("UptimeBar") }
  func testCalendarAudit() throws { try audit("Calendar") }
  func testBoardAudit() throws { try audit("Board") }
  func testPostCardAudit() throws { try audit("PostCard") }
  func testLatestPostCardAudit() throws { try audit("LatestPostCard") }
  func testSearchResultCardAudit() throws { try audit("SearchResultCard") }
  func testTableOfContentsAudit() throws { try audit("TableOfContents") }

  /// The value of a stock slider is its number. VoiceOver reads the text of the point.
  func testChartFollowsThePointer() {
    open("LineChart", style: "cofob")
    let chart = app.sliders["Water temperature"]
    reveal(chart)
    chart.coordinate(withNormalizedOffset: CGVector(dx: 0.99, dy: 0.5)).hover()
    XCTAssertTrue(hasValue("8", chart))
    chart.coordinate(withNormalizedOffset: CGVector(dx: 0.01, dy: 0.5)).hover()
    XCTAssertTrue(hasValue("0", chart))
  }

  func testUptimeBarFollowsThePointer() {
    open("UptimeBar", style: "cofob")
    let bar = app.sliders["API"]
    reveal(bar)
    bar.coordinate(withNormalizedOffset: CGVector(dx: 0.98, dy: 0.8)).hover()
    XCTAssertTrue(hasValue("6", bar))
    bar.coordinate(withNormalizedOffset: CGVector(dx: 0.35, dy: 0.8)).hover()
    XCTAssertTrue(hasValue("2", bar))
  }

  /// The order of the parts depends on the region.
  private func day(_ weekDay: String, _ number: Int) -> XCUIElement {
    app.buttons.matching(
      NSPredicate(format: "label BEGINSWITH %@ AND label MATCHES %@", weekDay, ".*\\b\(number)\\b.*")
    )
    .firstMatch
  }

  func testCalendar() {
    for style in ["cofob", "system"] {
      open("Calendar", style: style)
      let monday = day("Monday", 20)
      monday.click()
      XCTAssertTrue(monday.isSelected, style)
      app.buttons["Next month"].firstMatch.click()
      XCTAssertTrue(day("Saturday", 1).waitForExistence(timeout: 5), style)
    }
  }

  func testBoardMenu() {
    open("Board", style: "cofob")
    app.menuButtons["Move Print the map"].firstMatch.click()
    app.menuItems["Move to Done"].firstMatch.click()
    XCTAssertTrue(
      app.groups["Done"].staticTexts.matching(NSPredicate(format: "value == 'Print the map'"))
        .firstMatch.waitForExistence(timeout: 5))
  }

  func testBoardDrag() {
    open("Board", style: "cofob")
    let card = app.groups["Buy a tent"].firstMatch
    card.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.5)).click(
      forDuration: 0.3,
      thenDragTo: app.groups["Done"].firstMatch.coordinate(
        withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)), withVelocity: .slow, thenHoldForDuration: 0.5)
    XCTAssertTrue(app.groups["Done"].groups["Buy a tent"].firstMatch.waitForExistence(timeout: 5))
  }

  func testSearchResultKeyboard() throws {
    try requireKeyboardNavigation()
    open("SearchResultCard", style: "cofob")
    let link = app.descendants(matching: .any).matching(
      NSPredicate(format: "label CONTAINS 'subset a font' AND hasKeyboardFocus == true"))
    for _ in 0..<20 where link.count == 0 { press(.tab) }
    XCTAssertGreaterThan(link.count, 0)
    press(.space)
    XCTAssertTrue(text("Opened: How to subset a font").waitForExistence(timeout: 5))
  }
}
