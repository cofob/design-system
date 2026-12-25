import XCTest

/// The parts above a page. XCTest does not send Escape to iOS, so the tests close them with their buttons.
final class OverlayTests: GalleryTestCase {
  private func tap(_ button: String) {
    let element = app.scrollViews.firstMatch.buttons[button].firstMatch
    for _ in 0..<8 where !element.isHittable { app.scrollViews.firstMatch.swipeUp(velocity: .slow) }
    element.tap()
  }

  private func text(_ value: String) -> XCUIElement { app.staticTexts[value].firstMatch }

  func testDialog() {
    forEachStyle { style in
      show("Dialog", style: style)
      let content = text("All drafts and images in the project are removed.")
      tap("Delete project")
      XCTAssertTrue(content.waitForExistence(timeout: 5), style)
      app.buttons["Cancel"].firstMatch.tap()
      XCTAssertTrue(content.waitForNonExistence(timeout: 5), style)
      tap("Delete project")
      XCTAssertTrue(content.waitForExistence(timeout: 5), style)
      app.buttons["Close"].firstMatch.tap()
      XCTAssertTrue(content.waitForNonExistence(timeout: 5), style)
    }
  }

  func testDialogForm() {
    show("Dialog")
    tap("Rename")
    let field = app.textFields.firstMatch
    XCTAssertTrue(field.waitForExistence(timeout: 5))
    field.tap()
    field.typeText(" 7\n")
    XCTAssertTrue(text("Name: Field notes 7").waitForExistence(timeout: 5))
  }

  func testConfirmDialog() {
    show("ConfirmDialog")
    tap("Publish")
    app.alerts.buttons["Publish"].tap()
    XCTAssertTrue(text("Published").waitForExistence(timeout: 5))
    tap("Transfer project")
    app.alerts.buttons["Transfer"].tap()
    XCTAssertTrue(app.alerts.staticTexts["The new owner has no account."].waitForExistence(timeout: 5))
    app.alerts.buttons["Cancel"].tap()
    XCTAssertTrue(app.alerts.firstMatch.waitForNonExistence(timeout: 5))
  }

  func testDrawer() {
    show("Drawer")
    tap("Open cart")
    XCTAssertTrue(text("The cart is empty.").waitForExistence(timeout: 5))
    app.buttons["Close cart"].firstMatch.tap()
    XCTAssertTrue(text("The cart is empty.").waitForNonExistence(timeout: 5))
    XCTAssertTrue(text("Opened: 1").exists)
  }

  func testLightbox() {
    show("Lightbox")
    tap("Fir trees in a row")
    XCTAssertTrue(text("2 / 3").waitForExistence(timeout: 5))
    app.buttons["Next image"].firstMatch.tap()
    XCTAssertTrue(text("3 / 3").waitForExistence(timeout: 5))
    XCTAssertFalse(app.buttons["Next image"].firstMatch.isEnabled)
    let picture = app.images["A dark ridge under an orange sky"].firstMatch
    // The scroll of the button ends.
    sleep(1)
    picture.swipeRight(velocity: .fast)
    XCTAssertTrue(text("2 / 3").waitForExistence(timeout: 5))
    // The number changes in the middle of the scroll.
    sleep(1)
    // An iPad loses the first key after the start of the app.
    app.typeKey("a", modifierFlags: [])
    app.typeKey(.leftArrow, modifierFlags: [])
    XCTAssertTrue(text("1 / 3").waitForExistence(timeout: 5))
    // A swipe moves a large picture and does not change it.
    let lake = app.images["Green hills under a blue sky"].firstMatch
    lake.doubleTap()
    lake.swipeLeft()
    XCTAssertTrue(text("1 / 3").exists)
    app.buttons["Close"].firstMatch.tap()
    XCTAssertTrue(text("1 / 3").waitForNonExistence(timeout: 5))
  }

  func testLightboxBinding() {
    show("Lightbox")
    tap("View photos")
    app.buttons["Next image"].firstMatch.tap()
    XCTAssertTrue(text("2 / 2").waitForExistence(timeout: 5))
    app.buttons["Close"].firstMatch.tap()
    XCTAssertTrue(text("Open image: none").waitForExistence(timeout: 5))
  }

  func testPopover() {
    show("Popover")
    tap("Share")
    app.buttons["Copy link"].firstMatch.tap()
    XCTAssertTrue(text("Closed").waitForExistence(timeout: 5))
  }

  func testDropdownMenu() {
    show("DropdownMenu")
    tap("Note actions")
    app.buttons["Duplicate"].firstMatch.tap()
    XCTAssertTrue(text("Duplicate").waitForExistence(timeout: 5))
  }

  func testContextMenu() {
    show("ContextMenu")
    app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'budget.csv'")).firstMatch
      .press(forDuration: 1)
    app.buttons["Download budget.csv"].firstMatch.tap()
    XCTAssertTrue(text("Download: budget.csv").waitForExistence(timeout: 5))
  }

  func testCommandPalette() {
    show("CommandPalette")
    tap("Go to page")
    let field = app.textFields.firstMatch
    XCTAssertTrue(field.waitForExistence(timeout: 5))
    XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 5))
    field.typeText("inst")
    app.buttons["Installation"].firstMatch.tap()
    XCTAssertTrue(text("Page: Installation").waitForExistence(timeout: 5))
    tap("Go to page")
    XCTAssertTrue(field.waitForExistence(timeout: 5))
    app.buttons["Close"].firstMatch.tap()
    XCTAssertTrue(field.waitForNonExistence(timeout: 5))
  }
}
