import XCTest

/// The components of status, content, and navigation, and the toasts.
@MainActor
final class StatusUITests: GalleryTestCase {
  func testBadgeAudit() throws { try audit("Badge") }
  func testStatusIndicatorAudit() throws { try audit("StatusIndicator") }
  func testTagAudit() throws { try audit("Tag") }
  func testAlertAudit() throws { try audit("Alert") }
  func testCardAudit() throws { try audit("Card") }
  func testEmptyStateAudit() throws { try audit("EmptyState") }
  func testLogAudit() throws { try audit("Log") }
  func testStatAudit() throws { try audit("Stat") }
  func testSwatchAudit() throws { try audit("Swatch") }
  func testFormatNumberAudit() throws { try audit("FormatNumber") }
  func testFormatBytesAudit() throws { try audit("FormatBytes") }
  func testRelativeTimeAudit() throws { try audit("RelativeTime") }
  func testTimelineAudit() throws { try audit("Timeline") }
  func testProgressAudit() throws { try audit("Progress") }
  func testMeterAudit() throws { try audit("Meter") }
  func testCircularProgressAudit() throws { try audit("CircularProgress") }
  func testSkeletonAudit() throws { try audit("Skeleton") }
  func testPaginationAudit() throws { try audit("Pagination") }
  func testPageLinksAudit() throws { try audit("PageLinks") }
  func testStepperAudit() throws { try audit("Stepper") }
  func testTabsAudit() throws { try audit("Tabs") }
  func testTabNavAudit() throws { try audit("TabNav") }
  func testToastProviderAudit() throws { try audit("ToastProvider") }
  func testToastViewportAudit() throws { try audit("ToastViewport") }
  func testResponsiveImageAudit() throws { try audit("ResponsiveImage") }
  func testAvatarAudit() throws { try audit("Avatar") }

  /// An element of any type with this label or value.
  private func any(_ text: String) -> XCUIElement {
    app.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR value == %@", text, text))
      .firstMatch
  }

  private func button(beginning label: String) -> XCUIElement {
    app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", label)).firstMatch
  }

  // MARK: Navigation

  func testTabs() {
    for style in ["cofob", "system"] {
      open("Tabs", style: style)
      (style == "cofob" ? app.buttons["Logs"] : app.radioButtons["Logs"]).firstMatch.click()
      XCTAssertTrue(text("No warnings in the last build.").waitForExistence(timeout: 5), style)
      XCTAssertFalse(text("The build took 42 seconds.").exists, style)
    }
  }

  /// The tabs are one stop of Tab. The arrow keys select a tab and skip a disabled one.
  func testTabsKeyboard() throws {
    try requireKeyboardNavigation()
    open("Tabs", style: "cofob")
    XCTAssertTrue(reaches("Billing", in: app.descendants(matching: .any)))
    press(.home)
    XCTAssertTrue(text("12 EUR each month.").waitForExistence(timeout: 5))
    press(.leftArrow)
    XCTAssertTrue(text("120 EUR each year.").waitForExistence(timeout: 5))
    XCTAssertFalse(app.buttons["Team"].firstMatch.isSelected)
  }

  /// The arrow keys move only the focus. Space selects.
  func testManualTabsKeyboard() throws {
    try requireKeyboardNavigation()
    open("Tabs", style: "cofob")
    XCTAssertTrue(reaches("Reports", in: app.descendants(matching: .any)))
    press(.rightArrow)
    XCTAssertTrue(text("8,400 requests.").exists)
    press(.space)
    XCTAssertTrue(text("12 failed requests.").waitForExistence(timeout: 5))
  }

  func testTabNav() {
    open("TabNav", style: "cofob")
    let issues = app.buttons["Issues"].firstMatch
    issues.click()
    XCTAssertTrue(issues.isSelected)
    XCTAssertFalse(app.buttons["Overview"].firstMatch.isSelected)
  }

  func testTabNavKeyboard() throws {
    try requireKeyboardNavigation()
    open("TabNav", style: "cofob")
    let overview = app.buttons["Overview"].firstMatch
    XCTAssertTrue(overview.isSelected)
    // The page has only two rows of tabs, so the first focus after the toolbar is the first one.
    press(.tab)
    for _ in 0..<10 where overview.isSelected {
      press(.end)
      if overview.isSelected { press(.tab) }
    }
    XCTAssertTrue(app.buttons["Settings"].firstMatch.isSelected)
  }

  func testPagination() {
    for style in ["cofob", "system"] {
      open("Pagination", style: style)
      let next = app.buttons.matching(identifier: "Next").element(boundBy: 1)
      next.click()
      XCTAssertTrue(text("Page 2 of 3").waitForExistence(timeout: 5), style)
      next.click()
      XCTAssertTrue(text("Page 3 of 3").waitForExistence(timeout: 5), style)
      XCTAssertFalse(next.isEnabled, style)
    }
  }

  func testPaginationKeyboard() throws {
    try requireKeyboardNavigation()
    open("Pagination", style: "cofob")
    XCTAssertTrue(reaches("Page 12", in: app.buttons))
    press(.space)
    XCTAssertTrue(app.buttons["Page 14"].firstMatch.waitForExistence(timeout: 5))
    XCTAssertTrue(app.buttons["Page 12"].firstMatch.isSelected)
  }

  func testPageLinksKeyboard() throws {
    try requireKeyboardNavigation()
    open("PageLinks", style: "cofob")
    let link = app.descendants(matching: .any).matching(
      NSPredicate(format: "label CONTAINS 'Backups' AND hasKeyboardFocus == true"))
    for _ in 0..<20 where link.count == 0 { press(.tab) }
    XCTAssertGreaterThan(link.count, 0)
    press(.space)
    XCTAssertEqual(openedLinks, 1)
  }

  func testStepper() {
    open("Stepper", style: "cofob")
    button(beginning: "Confirm").click()
    XCTAssertTrue(text("Current step: confirm").waitForExistence(timeout: 5))
    XCTAssertTrue(hasValue("Completed", button(beginning: "Payment")))
  }

  func testStepperKeyboard() throws {
    try requireKeyboardNavigation()
    open("Stepper", style: "cofob")
    XCTAssertTrue(reaches("Payment", in: app.buttons))
    press(.space)
    XCTAssertTrue(text("Current step: payment").waitForExistence(timeout: 5))
  }

  // MARK: Status

  /// VoiceOver reads the text of the app or the percentage.
  func testValues() {
    open("Progress", style: "cofob")
    XCTAssertTrue(hasValue("42%", app.progressIndicators["Storage used"]))
    XCTAssertTrue(app.progressIndicators["Uploading images, 3 of 4 files"].exists)
    app.terminate()
    open("CircularProgress", style: "cofob")
    XCTAssertTrue(app.progressIndicators["Completed lessons, 3 / 8"].exists)
    app.terminate()
    open("Meter", style: "cofob")
    let backups = app.descendants(matching: .any).matching(
      NSPredicate(format: "label == 'Backups' AND value == '120 of 500 GB'"))
    XCTAssertGreaterThan(backups.count, 0)
  }

  func testAlertKeyboard() throws {
    try requireKeyboardNavigation()
    open("Alert", style: "cofob")
    XCTAssertTrue(reaches("Dismiss saved message", in: app.buttons))
    press(.space)
    XCTAssertTrue(app.buttons["Show alert"].waitForExistence(timeout: 5))
    XCTAssertFalse(app.buttons["Dismiss saved message"].exists)
  }

  func testTagKeyboard() throws {
    try requireKeyboardNavigation()
    open("Tag", style: "cofob")
    XCTAssertTrue(reaches("Remove color", in: app.buttons))
    press(.space)
    XCTAssertTrue(app.buttons["Remove color"].waitForNonExistence(timeout: 5))
    XCTAssertTrue(app.buttons["Remove layout"].exists)
  }

  func testCardLink() {
    open("Card", style: "cofob")
    app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'Reports'")).firstMatch
      .click()
    XCTAssertEqual(openedLinks, 1)
  }

  func testLogFollowsTheEnd() {
    open("Log", style: "cofob")
    app.buttons["Copy a file"].click()
    let line = text("Copied file 13")
    XCTAssertTrue(line.waitForExistence(timeout: 5))
    XCTAssertTrue(line.isHittable)
  }

  // MARK: Toasts

  func testToastCloses() {
    for style in ["cofob", "system"] {
      open("ToastProvider", style: style)
      app.buttons["Save changes"].click()
      let close = app.buttons["Close"].firstMatch
      XCTAssertTrue(close.waitForExistence(timeout: 5), style)
      // The pointer is on the button of the page, so the time of the toast goes on.
      XCTAssertTrue(close.waitForNonExistence(timeout: 15), style)
    }
  }

  func testToastCloseButton() {
    open("ToastProvider", style: "cofob")
    // This toast has no duration.
    app.buttons["Go offline"].click()
    let close = app.buttons["Close"].firstMatch
    XCTAssertTrue(close.waitForExistence(timeout: 5))
    close.click()
    XCTAssertTrue(close.waitForNonExistence(timeout: 5))
  }

  func testToastAction() {
    open("ToastProvider", style: "cofob")
    app.buttons["Archive note"].click()
    XCTAssertTrue(text("Archived").waitForExistence(timeout: 5))
    app.buttons["Undo"].click()
    XCTAssertTrue(text("Active").waitForExistence(timeout: 5))
    XCTAssertTrue(app.buttons["Undo"].waitForNonExistence(timeout: 5))
  }

  func testToastShowsTheResultOfATask() {
    open("ToastProvider", style: "cofob")
    app.buttons["Publish site"].click()
    XCTAssertTrue(any("Publishing the site").waitForExistence(timeout: 5))
    XCTAssertTrue(any("12 pages published").waitForExistence(timeout: 10))
  }
}
