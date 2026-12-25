import XCTest

/// Runs the accessibility audit of the OS on each page, from top to bottom.
final class AccessibilityTests: GalleryTestCase {
  func testButton() throws { try audit("Button") }
  func testSwitch() throws { try audit("Switch") }
  func testTextField() throws { try audit("TextField") }

  private func audit(_ page: String) throws {
    for style in Self.styles {
      try audit(page, style: style, for: .all)
      try audit(page, style: style, colorMode: "dark", for: .contrast)
      try audit(page, style: style, textSize: "AccessibilityXXXL", for: [.textClipped, .hitRegion])
    }
  }

  private func audit(
    _ page: String, style: String, colorMode: String = "light", textSize: String = "L",
    for audit: XCUIAccessibilityAuditType
  ) throws {
    var types = audit
    let app = open(page, style: style, colorMode: colorMode, textSize: textSize)
    let window = app.windows.firstMatch.frame
    let top = app.navigationBars.firstMatch.frame.maxY
    let title = app.scrollViews.firstMatch.staticTexts.firstMatch
    var position = CGFloat.infinity
    // The page has its end when a swipe does not move the first title.
    while title.frame.minY < position {
      position = title.frame.minY
      try app.performAccessibilityAudit(for: types) { issue in
        guard let element = issue.element else {
          XCTFail("\(page) \(style) \(colorMode) \(textSize): \(issue.detailedDescription)")
          return true
        }
        let frame = element.frame
        // The bar and the edge of the screen cover a part of the page. The audit sees it after the next swipe.
        if frame.minY < top || frame.maxY > window.maxY - 44, frame.height < window.height / 2 { return true }
        if self.isAllowed(issue.auditType, element) { return true }
        XCTFail(
          "\(page) \(style) \(colorMode) \(textSize): \(issue.compactDescription) \(element.label) "
            + "type \(element.elementType.rawValue) \(frame) "
            + issue.detailedDescription)
        return true
      }
      app.scrollViews.firstMatch.swipeUp(velocity: .slow)
      // Text that the bar covers in part is reported as text without an element.
      types.remove(.elementDetection)
    }
  }

  private func isAllowed(_ type: XCUIAccessibilityAuditType, _ element: XCUIElement) -> Bool {
    switch type {
    case .contrast:
      // WCAG has no contrast rule for a disabled control. For a switch the audit compares the thumb with the track
      // as if they were text. ThemeTests checks the colors of the text.
      !element.isEnabled || [.switch, .toggle].contains(element.elementType)
    case .textClipped:
      // The text of a field with one line scrolls.
      element.elementType == .textField
    case .sufficientElementDescription:
      element.label == "example.com/field-notes"
    default: false
    }
  }
}
