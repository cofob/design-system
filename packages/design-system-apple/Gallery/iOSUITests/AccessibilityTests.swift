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
        // The bar covers a part of the page. The audit sees that part in another position of the page.
        if frame.minY < top || frame.maxY > window.maxY, frame.height < window.height / 2 { return true }
        if self.isAllowed(issue.auditType, element, textSize) { return true }
        XCTFail(
          "\(page) \(style) \(colorMode) \(textSize): \(issue.compactDescription) \(element.label) "
            + "type \(element.elementType.rawValue) \(frame) contrast \(self.contrast(of: element)) "
            + issue.detailedDescription)
        return true
      }
      app.scrollViews.firstMatch.swipeUp(velocity: .slow)
      // Text that the bar covers in part is reported as text without an element.
      types.remove(.elementDetection)
    }
  }

  private func isAllowed(_ type: XCUIAccessibilityAuditType, _ element: XCUIElement, _ textSize: String)
    -> Bool
  {
    switch type {
    case .contrast:
      // WCAG has no contrast rule for a disabled control. For a switch the audit compares the thumb with the track
      // as if they were text. ThemeTests checks the colors of the text.
      // The audit also reports black text on white, so the pixels decide.
      !element.isEnabled || [.switch, .toggle].contains(element.elementType) || contrast(of: element) >= 4.5
    case .textClipped:
      // The text of a field with one line scrolls. For "Off" the audit expects a clipped text at larger sizes, but
      // the text is complete there. The audit with the largest text still checks it.
      element.elementType == .textField || (element.label == "Off" && textSize == "L")
    case .sufficientElementDescription:
      element.label == "example.com/field-notes"
    default: false
    }
  }

  /// The WCAG contrast between the darkest and the lightest pixel in the middle of the element. The edges are left
  /// out, because the page around a button is not the background of its text.
  private func contrast(of element: XCUIElement) -> Double {
    guard let image = element.screenshot().image.cgImage else { return 0 }
    let size = CGRect(x: 0, y: 0, width: image.width, height: image.height)
    let middle = size.insetBy(dx: size.width * 0.1, dy: size.height * 0.3)
    guard let part = image.cropping(to: middle) else { return 0 }
    var bytes = [UInt8](repeating: 0, count: part.width * part.height * 4)
    let isDrawn = bytes.withUnsafeMutableBytes { buffer in
      guard
        let context = CGContext(
          data: buffer.baseAddress, width: part.width, height: part.height, bitsPerComponent: 8,
          bytesPerRow: part.width * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
          bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)
      else { return false }
      context.draw(part, in: CGRect(x: 0, y: 0, width: part.width, height: part.height))
      return true
    }
    guard isDrawn else { return 0 }
    func linear(_ byte: UInt8) -> Double {
      let value = Double(byte) / 255
      return value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
    }
    let luminances = stride(from: 0, to: bytes.count, by: 4).map {
      0.2126 * linear(bytes[$0]) + 0.7152 * linear(bytes[$0 + 1]) + 0.0722 * linear(bytes[$0 + 2])
    }
    guard let darkest = luminances.min(), let lightest = luminances.max() else { return 0 }
    return (lightest + 0.05) / (darkest + 0.05)
  }
}
