import XCTest

/// The components of status, navigation, and toasts after a tap.
final class StatusTests: GalleryTestCase {
  func testTabs() {
    forEachStyle { style in
      show("Tabs", style: style)
      app.buttons["Logs"].firstMatch.tap()
      XCTAssert(app.staticTexts["No warnings in the last build."].waitForExistence(timeout: 5), style)
      XCTAssertFalse(app.staticTexts["The build took 42 seconds."].exists, style)
      XCTAssert(app.buttons["Logs"].firstMatch.isSelected, style)
      app.buttons["Team"].firstMatch.tap()
      XCTAssertFalse(app.staticTexts["Not available yet."].exists, style)
    }
  }

  /// The selected tab is visible in a strip that is wider than the screen.
  func testTabNavScrollsToTheSelection() {
    show("TabNav")
    let selected = app.buttons["Exports"]
    XCTAssert(selected.isHittable)
    XCTAssert(selected.isSelected)
    // An iPad shows more tabs.
    if UIDevice.current.userInterfaceIdiom == .phone {
      XCTAssertFalse(app.buttons["Profile"].isHittable)
    }
  }

  func testPagination() {
    forEachStyle { style in
      show("Pagination", style: style)
      let next = app.buttons.matching(identifier: "Next").element(boundBy: 1)
      next.tap()
      XCTAssert(app.staticTexts["Page 2 of 3"].waitForExistence(timeout: 5), style)
      next.tap()
      XCTAssert(app.staticTexts["Page 3 of 3"].waitForExistence(timeout: 5), style)
      XCTAssertFalse(next.isEnabled, style)
      XCTAssert(app.buttons["Page 3"].exists, style)
    }
  }

  func testStepper() {
    show("Stepper")
    let last = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Confirm'")).firstMatch
    while !last.isHittable { app.scrollViews.firstMatch.swipeUp(velocity: .slow) }
    last.tap()
    XCTAssert(app.staticTexts["Current step: confirm"].waitForExistence(timeout: 5))
    XCTAssert(last.isSelected)
    expect(
      app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Payment'")).firstMatch, value: "Completed")
  }

  /// VoiceOver reads the text of the app or the percentage.
  func testValues() {
    show("Progress")
    expect(app.progressIndicators["Storage used"], value: "42%")
    XCTAssert(app.progressIndicators["Uploading images, 3 of 4 files"].exists)
    show("CircularProgress")
    XCTAssert(app.progressIndicators["Completed lessons, 3 / 8"].exists)
    show("Meter")
    expect(app.descendants(matching: .any)["Backups"].firstMatch, value: "120 of 500 GB")
    expect(app.descendants(matching: .any)["Battery"].firstMatch, value: "80%")
  }

  func testAlertCloses() {
    show("Alert")
    let close = app.buttons["Dismiss saved message"]
    while !close.isHittable { app.scrollViews.firstMatch.swipeUp(velocity: .slow) }
    close.tap()
    XCTAssert(app.buttons["Show alert"].waitForExistence(timeout: 5))
    XCTAssertFalse(close.exists)
  }

  // MARK: Log

  func testLogFollowsTheEnd() {
    show("Log")
    let add = app.buttons["Copy a file"]
    let log = app.scrollViews["Copied files"]
    func isVisible(_ line: String) -> Bool {
      let line = app.staticTexts[line]
      return line.exists && log.frame.insetBy(dx: 0, dy: -1).contains(line.frame)
    }
    XCTAssert(isVisible("Copied file 12"))
    add.tap()
    XCTAssert(app.staticTexts["Copied file 13"].waitForExistence(timeout: 5))
    XCTAssert(isVisible("Copied file 13"))

    // Not while the person reads older lines.
    log.swipeDown(velocity: .slow)
    XCTAssertFalse(isVisible("Copied file 13"))
    add.tap()
    add.tap()
    XCTAssertFalse(isVisible("Copied file 14"))
    log.swipeUp(velocity: .fast)
    XCTAssert(isVisible("Copied file 15"))
  }

  func testLogIsLazy() {
    show("Log")
    let last = app.staticTexts["Checked page 10000"]
    while !last.exists || !last.isHittable { app.scrollViews.firstMatch.swipeUp(velocity: .slow) }
    let lines = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Checked page'"))
    XCTAssertLessThan(lines.count, 100)
  }

  // MARK: Toasts

  func testToastClosesAfterItsTime() {
    forEachStyle { style in
      show("ToastProvider", style: style)
      app.buttons["Save changes"].tap()
      let toast = app.staticTexts["Changes saved, The new version is live."]
      XCTAssert(toast.waitForExistence(timeout: 5), style)
      // The toast is above the home indicator.
      XCTAssertLessThan(toast.frame.maxY, app.frame.maxY - 20, style)
      XCTAssert(toast.waitForNonExistence(timeout: 15), style)
    }
  }

  func testToastAction() {
    show("ToastProvider")
    let archive = app.buttons["Archive note"]
    archive.tap()
    XCTAssert(app.staticTexts["Archived"].waitForExistence(timeout: 5))
    app.buttons["Undo"].tap()
    XCTAssert(app.staticTexts["Active"].waitForExistence(timeout: 5))
    XCTAssert(app.staticTexts["Note archived"].waitForNonExistence(timeout: 5))
  }

  func testToastSwipe() {
    show("ToastProvider")
    let offline = app.buttons["Go offline"]
    while !offline.isHittable { app.scrollViews.firstMatch.swipeUp(velocity: .slow) }
    offline.tap()
    let toast = app.staticTexts["Offline"]
    XCTAssert(toast.waitForExistence(timeout: 5))
    toast.swipeRight(velocity: .fast)
    XCTAssert(toast.waitForNonExistence(timeout: 5))
  }

  func testToastShowsTheResultOfATask() {
    show("ToastProvider")
    let publish = app.buttons["Publish site"]
    while !publish.isHittable { app.scrollViews.firstMatch.swipeUp(velocity: .slow) }
    publish.tap()
    XCTAssert(app.staticTexts["Publishing the site"].waitForExistence(timeout: 5))
    XCTAssert(app.staticTexts["12 pages published"].waitForExistence(timeout: 10))
  }
}
