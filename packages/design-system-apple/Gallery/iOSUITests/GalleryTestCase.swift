import XCTest

/// Shows gallery pages in an app that starts one time for all tests of a class.
@MainActor
class GalleryTestCase: XCTestCase {
  static let app = XCUIApplication()
  private static let show = StateChannel(PageState.show)
  private static let shown = StateChannel(PageState.shown)
  private static var number = 0

  var app: XCUIApplication { Self.app }

  override func setUp() async throws { continueAfterFailure = true }

  /// Returns the real distance from the top, which is smaller at the end of the page.
  @discardableResult
  func show(
    _ page: String, style: String = "cofob", isDark: Bool = false, density: String = "comfortable",
    hasLargestText: Bool = false, offset: Int = 0
  ) -> Int {
    if app.state != .runningForeground {
      app.launchArguments = ["-remote", "YES"]
      app.launch()
    }
    Self.number = (Self.number + 1) % 2048
    var state = PageState(page: page)
    state.isSystem = style == "system"
    state.isDark = isDark
    state.density = ["comfortable", "compact", "dense"].firstIndex(of: density)!
    state.hasLargestText = hasLargestText
    state.offset = offset
    state.number = Self.number
    Self.show.send(state)
    let end = Date.now.addingTimeInterval(10)
    while Self.shown.state.number != Self.number || Self.shown.state.page != state.page {
      guard Date.now < end else {
        XCTFail("The app did not show \(page).")
        return 0
      }
      RunLoop.current.run(until: .now.addingTimeInterval(0.01))
    }
    return Self.shown.state.offset
  }

  /// The value of a control changes some time after a tap or a key.
  func expect(
    _ element: XCUIElement, value: String, _ message: String = "", line: UInt = #line
  ) {
    let predicate = NSPredicate(format: "value == %@", value)
    let result = XCTWaiter.wait(
      for: [XCTNSPredicateExpectation(predicate: predicate, object: element)], timeout: 5)
    XCTAssertEqual(result, .completed, "\(message) \(element.value ?? "")", line: line)
  }

  func forEachStyle(_ body: (String) throws -> Void) rethrows {
    for style in ["cofob", "system"] { try body(style) }
  }
}
