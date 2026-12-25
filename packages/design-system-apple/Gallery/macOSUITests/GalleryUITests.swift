import XCTest

@MainActor
final class GalleryUITests: XCTestCase {
  private let app = XCUIApplication()

  override func tearDown() async throws { app.terminate() }

  private func open(_ page: String, style: String) {
    // Keyboard navigation is off by default on the Mac. The last argument turns it on for this process only.
    app.launchArguments = [
      "-page", page, "-style", style, "-colorMode", "light", "-density", "compact",
      "-AppleKeyboardUIMode", "3",
    ]
    app.launch()
    XCTAssertTrue(app.windows.firstMatch.waitForExistence(timeout: 10))
  }

  /// Moves with Tab and presses Space at each stop until the condition is true.
  private func pressesWithTheKeyboard(until condition: () -> Bool) -> Bool {
    for _ in 0..<40 {
      app.typeKey(.tab, modifierFlags: [])
      app.typeKey(.space, modifierFlags: [])
      if condition() { return true }
      app.typeKey(.escape, modifierFlags: [])
    }
    return false
  }

  private func checkButton(_ style: String) {
    open("Button", style: style)
    let loading = app.buttons.matching(NSPredicate(format: "label == 'Publish' AND value == 'Loading'"))
    XCTAssertTrue(pressesWithTheKeyboard { loading.count > 0 })
  }

  func testButtonKeyboardCofob() { checkButton("cofob") }
  func testButtonKeyboardSystem() { checkButton("system") }

  private func checkSwitch(_ style: String) {
    open("Switch", style: style)
    let toggle = app.switches.firstMatch
    XCTAssertTrue(toggle.waitForExistence(timeout: 5))
    let before = "\(toggle.value ?? "")"
    XCTAssertTrue(pressesWithTheKeyboard { "\(toggle.value ?? "")" != before })
  }

  func testSwitchKeyboardCofob() { checkSwitch("cofob") }
  func testSwitchKeyboardSystem() { checkSwitch("system") }

  private func audit(_ page: String) throws {
    for style in ["cofob", "system"] {
      open(page, style: style)
      try app.performAccessibilityAudit()
    }
  }

  func testButtonAudit() throws { try audit("Button") }
  func testSwitchAudit() throws { try audit("Switch") }
  func testTextFieldAudit() throws { try audit("TextField") }
}
