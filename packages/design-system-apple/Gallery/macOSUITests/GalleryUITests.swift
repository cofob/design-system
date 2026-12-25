import XCTest

@MainActor
final class GalleryUITests: XCTestCase {
  func testOpensThePages() {
    let app = XCUIApplication()
    app.launchArguments = ["-page", "Button"]
    app.launch()
    XCTAssertTrue(app.buttons["Save changes"].waitForExistence(timeout: 10))
  }
}
