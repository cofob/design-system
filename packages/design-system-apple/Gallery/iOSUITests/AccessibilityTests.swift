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
    var last = Data()
    while true {
      let picture = app.screenshot().pngRepresentation
      if picture == last { return }
      last = picture
      try app.performAccessibilityAudit(for: types) { issue in
        let element = issue.element
        // WCAG has no contrast rule for a disabled control. A loading button is disabled too.
        if issue.auditType == .contrast, element?.isEnabled == false || element?.value as? String == "Loading" {
          return true
        }
        XCTFail(
          "\(page) \(style) \(colorMode) \(textSize): \(issue.compactDescription) \(element?.label ?? "") "
            + "\(element?.frame ?? .zero) \(issue.detailedDescription)")
        return true
      }
      app.scrollViews.firstMatch.swipeUp(velocity: .slow)
    }
  }
}
