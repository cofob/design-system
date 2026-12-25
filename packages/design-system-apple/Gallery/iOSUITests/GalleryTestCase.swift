import XCTest

/// Opens a gallery page in a given state.
@MainActor
class GalleryTestCase: XCTestCase {
  static let pages = ["Button", "Switch", "TextField"]
  static let styles = ["cofob", "system"]

  @discardableResult
  func open(
    _ page: String, style: String = "cofob", colorMode: String = "light", density: String = "comfortable",
    textSize: String = "L"
  ) -> XCUIApplication {
    continueAfterFailure = true
    let app = XCUIApplication()
    app.launchArguments = [
      "-page", page, "-style", style, "-colorMode", colorMode, "-density", density,
      "-UIPreferredContentSizeCategoryName", "UICTContentSizeCategory\(textSize)",
    ]
    app.launch()
    XCTAssertTrue(app.navigationBars[page].waitForExistence(timeout: 10))
    return app
  }

  /// The controls of the page, without the ones in the bars. A stock switch has a second switch without a label inside.
  func controls(in app: XCUIApplication) throws -> [any XCUIElementSnapshot] {
    func find(in element: any XCUIElementSnapshot) -> [any XCUIElementSnapshot] {
      let types: [XCUIElement.ElementType] = [.button, .switch, .toggle, .textField]
      let isControl = types.contains(element.elementType) && !element.label.isEmpty
      return (isControl ? [element] : []) + element.children.flatMap(find)
    }
    return find(in: try app.scrollViews.firstMatch.snapshot())
  }
}
