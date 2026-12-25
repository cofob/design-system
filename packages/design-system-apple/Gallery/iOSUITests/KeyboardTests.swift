import XCTest

final class KeyboardTests: GalleryTestCase {
  /// A hardware keyboard moves between the fields with Tab. iPadOS moves to buttons only with Full Keyboard Access.
  func testTabMovesBetweenFields() {
    for style in Self.styles {
      let app = open("TextField", style: style)
      app.textFields["Name"].firstMatch.tap()
      app.typeKey(.tab, modifierFlags: [])
      app.typeText("me@example.com")
      XCTAssertEqual(app.textFields["Email, required"].value as? String, "me@example.com", style)
    }
  }

  /// The modifiers of the app reach the stock field.
  func testKeyboardTypes() {
    let app = open("TextField")
    app.textFields["Email, required"].tap()
    XCTAssertTrue(app.keyboards.keys["@"].waitForExistence(timeout: 5))
    let price = app.textFields["Price"]
    if !price.isHittable { app.scrollViews.firstMatch.swipeUp() }
    price.tap()
    XCTAssertTrue(app.keyboards.keys["5"].waitForExistence(timeout: 5))
  }
}
