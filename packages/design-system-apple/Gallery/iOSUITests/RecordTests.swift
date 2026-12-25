import XCTest

final class RecordPageTests: PageTestCase {
  func testSparkline() throws { try check("Sparkline") }
  func testLineChart() throws { try check("LineChart") }
  func testUptimeBar() throws { try check("UptimeBar") }
  func testCalendar() throws { try check("Calendar") }
  func testBoard() throws { try check("Board") }
  func testPostCard() throws { try check("PostCard") }
  func testLatestPostCard() throws { try check("LatestPostCard") }
  func testSearchResultCard() throws { try check("SearchResultCard") }
  func testTableOfContents() throws { try check("TableOfContents") }
}

final class RecordTests: GalleryTestCase {
  func testLineChart() {
    show("LineChart")
    let chart = app.sliders["Water temperature"]
    XCTAssertEqual(chart.value as? String, "Minutes 40: Kettle 99")
    // The cursor stays only while the finger is on the chart.
    chart.coordinate(withNormalizedOffset: CGVector(dx: 0.1, dy: 0.5)).press(forDuration: 0.5)
    XCTAssertEqual(chart.value as? String, "Minutes 40: Kettle 99")
  }

  func testUptimeBar() {
    show("UptimeBar")
    XCTAssertEqual(app.sliders["API"].value as? String, "Sunday: Operational")
  }

  /// A swipe that starts on a chart scrolls the page.
  func testChartScrolls() {
    show("LineChart")
    let chart = app.sliders["Water temperature"]
    let top = chart.frame.minY
    chart.swipeUp()
    XCTAssertLessThan(chart.frame.minY, top - 50)
  }

  /// The order of the parts depends on the region.
  private func day(_ weekDay: String, _ number: Int) -> XCUIElement {
    app.buttons.matching(
      NSPredicate(format: "label BEGINSWITH %@ AND label MATCHES %@", weekDay, ".*\\b\(number)\\b.*")
    )
    .firstMatch
  }

  func testCalendar() {
    forEachStyle { style in
      show("Calendar", style: style)
      let monday = day("Monday", 20)
      monday.tap()
      XCTAssertTrue(monday.isSelected, style)
      app.buttons["Next month"].firstMatch.tap()
      XCTAssertTrue(day("Saturday", 1).waitForExistence(timeout: 5), style)
    }
  }

  func testBoardMenu() {
    show("Board")
    app.buttons["Move Print the map"].firstMatch.tap()
    app.buttons["Move to In progress"].firstMatch.tap()
    let moved = app.otherElements["In progress"].staticTexts["Print the map"].firstMatch
    XCTAssertTrue(moved.waitForExistence(timeout: 5))
  }

  func testBoardDrag() {
    show("Board")
    let target = app.otherElements["In progress"].firstMatch
    app.staticTexts["Buy a tent"].firstMatch.press(
      forDuration: 1, thenDragTo: app.staticTexts["Book the train"].firstMatch, withVelocity: .slow,
      thenHoldForDuration: 0.5)
    XCTAssertTrue(target.staticTexts["Buy a tent"].firstMatch.waitForExistence(timeout: 5))
  }

  func testOpensACard() {
    show("SearchResultCard")
    let card = app.descendants(matching: .any).matching(
      NSPredicate(format: "label CONTAINS 'subset a font'")
    ).firstMatch
    if !card.isHittable { app.scrollViews.firstMatch.swipeUp() }
    card.tap()
    XCTAssertTrue(app.staticTexts["Opened: How to subset a font"].waitForExistence(timeout: 5))
  }
}
