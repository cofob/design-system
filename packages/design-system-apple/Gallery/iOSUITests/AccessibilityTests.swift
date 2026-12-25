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
    for types: XCUIAccessibilityAuditType
  ) throws {
    let app = open(page, style: style, colorMode: colorMode, textSize: textSize)
    let window = app.windows.firstMatch.frame
    let top = app.navigationBars.firstMatch.frame.maxY
    var last = Data()
    while true {
      let picture = app.screenshot().pngRepresentation
      if picture == last { return }
      last = picture
      try app.performAccessibilityAudit(for: types) { issue in
        guard let element = issue.element else {
          XCTFail("\(page) \(style) \(colorMode) \(textSize): \(issue.detailedDescription)")
          return true
        }
        let frame = element.frame
        // The bar covers a part of the page. The audit sees that part in another position of the page.
        if frame.minY < top || frame.maxY > window.maxY, frame.height < window.height / 2 { return true }
        if self.isAllowed(issue.auditType, element) { return true }
        XCTFail(
          "\(page) \(style) \(colorMode) \(textSize): \(issue.compactDescription) \(element.label) \(frame) "
            + issue.detailedDescription)
        return true
      }
      app.scrollViews.firstMatch.swipeUp(velocity: .slow)
    }
  }

  private func isAllowed(_ type: XCUIAccessibilityAuditType, _ element: XCUIElement) -> Bool {
    switch type {
    case .contrast:
      // WCAG has no contrast rule for a disabled control. For a switch the audit compares the thumb with the track
      // as if they were text. ThemeTests checks the colors of the text.
      !element.isEnabled || element.elementType == .switch
    case .textClipped:
      // The text of a field with one line scrolls.
      element.elementType == .textField
    case .sufficientElementDescription:
      element.label == "example.com/field-notes"
    default: false
    }
  }
}
