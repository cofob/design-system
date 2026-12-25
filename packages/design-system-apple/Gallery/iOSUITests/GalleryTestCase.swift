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

  /// The innermost controls with a label. The bars are not a part of the page.
  func controls(in app: XCUIApplication) throws -> [any XCUIElementSnapshot] {
    func find(in element: any XCUIElementSnapshot) -> [any XCUIElementSnapshot] {
      let inner = element.children.flatMap(find)
      let types: [XCUIElement.ElementType] = [.button, .switch, .toggle, .textField]
      let isControl = types.contains(element.elementType) && !element.label.isEmpty
      return inner.isEmpty && isControl ? [element] : inner
    }
    return find(in: try app.scrollViews.firstMatch.snapshot())
  }
}
