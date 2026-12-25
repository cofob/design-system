import XCTest

final class AccessibilityTests: GalleryTestCase {
  func testButton() throws { try audit("Button") }
  func testSwitch() throws { try audit("Switch") }
  func testTextField() throws { try audit("TextField") }

  private func audit(_ page: String) throws {
    for style in Self.styles {
      for (colorMode, textSize) in [("light", "L"), ("dark", "L"), ("light", "AccessibilityXXXL")] {
        try XCTContext.runActivity(named: "\(page) \(style) \(colorMode) \(textSize)") { activity in
          let app = open(page, style: style, colorMode: colorMode, textSize: textSize)
          try app.performAccessibilityAudit { issue in
            XCTFail(
              "\(activity.name): \(issue.compactDescription) \(issue.element?.label ?? "") \(issue.element?.frame ?? .zero)")
            return true
          }
        }
      }
    }
  }
}
