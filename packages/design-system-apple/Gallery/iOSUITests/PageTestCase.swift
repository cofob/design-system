import XCTest

/// The checks of a page that need no knowledge of its component: the targets, the contrast, and the accessibility
/// audit of the OS.
class PageTestCase: GalleryTestCase {
  func check(_ page: String) throws {
    try forEachStyle { style in
      for density in ["comfortable", "compact", "dense"] {
        show(page, style: style, density: density)
        try checkTargets("\(page) \(style) \(density)")
      }
      // The contrast audit reports black text on white. The pixels decide.
      try audit(page, style: style, for: .all.subtracting(.contrast))
      try forEachPart(page, style: style, isDark: true) { offset, elements, _ in
        checkContrast(of: elements, "\(page) \(style) dark at \(offset)")
      }
      try audit(page, style: style, hasLargestText: true, for: .textClipped)
      show(page, style: style, hasLargestText: true)
      try checkTargets("\(page) \(style) largest text")
    }
  }

  // MARK: Targets

  /// WCAG has no size for a link in a sentence.
  private static let linksInText = ["installation guide", "terms of use"]

  /// The area of each control has at least 44 pt, and areas of neighbors do not overlap. Attached buttons share a
  /// border of 1 pt. The frame is rounded to pixels.
  private func checkTargets(_ place: String) throws {
    let controls = try controls()
    for (index, control) in controls.enumerated() where !Self.linksInText.contains(control.label) {
      let text = "\(place), \(control.label): \(control.frame)"
      // The compact date picker of the OS always has this height.
      let isDatePicker = ["Date Picker", "Time Picker"].contains(control.label)
      XCTAssertGreaterThanOrEqual(control.frame.height, isDatePicker ? 33.9 : 43.6, text)
      XCTAssertGreaterThanOrEqual(control.frame.width, 43.6, text)
      for other in controls.dropFirst(index + 1) {
        let overlap = control.frame.intersection(other.frame)
        XCTAssertFalse(
          overlap.width > 1.1 && overlap.height > 1.1, "\(text) covers \(other.label) \(other.frame)")
      }
    }
  }

  /// The innermost controls with a label.
  private func controls() throws -> [any XCUIElementSnapshot] {
    func find(in element: any XCUIElementSnapshot) -> [any XCUIElementSnapshot] {
      let inner = element.children.flatMap(find)
      let types: [XCUIElement.ElementType] = [
        .button, .switch, .toggle, .textField, .secureTextField, .searchField, .textView, .slider, .link,
        .popUpButton, .menuButton, .datePicker, .colorWell, .stepper, .radioButton, .checkBox,
      ]
      let isControl = types.contains(element.elementType) && !element.label.isEmpty
      return inner.isEmpty && isControl ? [element] : inner
    }
    return find(in: try app.scrollViews.firstMatch.snapshot())
  }

  // MARK: Parts of the page

  /// Scrolls so that each element is complete in one part of the page.
  private func forEachPart(
    _ page: String, style: String, isDark: Bool = false, hasLargestText: Bool = false,
    _ body: (Int, [any XCUIElementSnapshot], CGRect) throws -> Void
  ) throws {
    func leaves(_ element: any XCUIElementSnapshot) -> [any XCUIElementSnapshot] {
      // The segments of a disabled picker report that they are enabled.
      element.children.isEmpty || !element.isEnabled ? [element] : element.children.flatMap(leaves)
    }
    var next = 0
    var last = -1
    while true {
      let offset = show(page, style: style, isDark: isDark, hasLargestText: hasLargestText, offset: next)
      guard offset > last else { return }
      last = offset
      let scrollView = try app.scrollViews.firstMatch.snapshot()
      let elements = leaves(scrollView)
      let visible = scrollView.frame
      try body(offset, elements.filter { visible.contains($0.frame) }, visible)
      let hidden = elements.map(\.frame).filter { $0.maxY > visible.maxY + 0.5 && $0.height < visible.height }
      guard let top = hidden.map(\.minY).min() else { return }
      next = offset + Int(top - visible.minY)
    }
  }

  // MARK: Audit

  private func audit(
    _ page: String, style: String, hasLargestText: Bool = false, for audit: XCUIAccessibilityAuditType
  ) throws {
    var types = audit
    try forEachPart(page, style: style, hasLargestText: hasLargestText) { offset, elements, visible in
      if !hasLargestText { checkContrast(of: elements, "\(page) \(style) light at \(offset)") }
      try runAudit(types) { issue in
        let place = "\(page) \(style)\(hasLargestText ? " largest text" : "") at \(offset)"
        guard let element = issue.element else {
          // The value next to a slider and the labels in a column are hidden, because the control has the same text.
          if ["Slider", "FieldList", "FieldLayout", "FieldRow"].contains(page),
            issue.auditType == .elementDetection
          {
            return true
          }
          XCTFail("\(place): \(issue.detailedDescription)")
          return true
        }
        let frame = element.frame
        // The edge of the screen cuts the element. It is complete in another part.
        if frame.minY < visible.minY || frame.maxY > visible.maxY, frame.height < visible.height {
          return true
        }
        if self.isAllowed(issue.auditType, element) { return true }
        XCTFail(
          "\(place): \(issue.compactDescription) \(element.label) type \(element.elementType.rawValue) "
            + "\(frame) \(issue.detailedDescription)")
        return true
      }
      // Text that the edge cuts is reported as text without an element.
      types.remove(.elementDetection)
    }
  }

  /// On a slow Mac the audit can end with a timeout. It then starts again.
  private func runAudit(
    _ types: XCUIAccessibilityAuditType, _ handler: @escaping (XCUIAccessibilityAuditIssue) throws -> Bool
  ) throws {
    for _ in 0..<2 {
      do {
        return try app.performAccessibilityAudit(for: types, handler)
      } catch let error as NSError where error.code == -56 {}
    }
    try app.performAccessibilityAudit(for: types, handler)
  }

  /// The findings that are not problems, each with its reason.
  private func isAllowed(_ type: XCUIAccessibilityAuditType, _ element: XCUIElement) -> Bool {
    switch type {
    case .textClipped:
      // The text of a field with one line scrolls. The audit reports "Off" at each size, but the pictures of the
      // largest text show it complete. The texts at the end are the examples with a number of lines.
      // "Notes on web design", "Release notes", and "B" with the name "Bold" are complete in the pictures too.
      [.textField, .secureTextField].contains(element.elementType)
        || ["Off", "Bold", "Notes on web design", "Release notes"].contains(element.label)
        || ["Moving a photo archive", "The new version starts faster", "The drawings are ready"].contains {
          element.label.hasPrefix($0)
        }
    case .hitRegion:
      // A spinner is not a control.
      [.activityIndicator, .progressIndicator].contains(element.elementType)
    case .dynamicType:
      // The slider of this example sets the size.
      element.label == "Field notes"
    case .sufficientElementDescription:
      ["example.com/field-notes", "relay-01.example.com", "relay:2.4.0", "interview.mp3"].contains(
        element.label)
    default: false
    }
  }

  // MARK: Contrast

  /// Measures the contrast of each text. WCAG has no contrast rule for a disabled control. ThemeTests checks the
  /// labels of switches.
  private func checkContrast(of elements: [any XCUIElementSnapshot], _ place: String) {
    let picture = app.screenshot().image
    for element in elements where element.isEnabled && Self.hasText(element) {
      guard let part = picture.cropped(to: element.frame) else { continue }
      XCTAssertGreaterThanOrEqual(contrast(in: part), 4.5, "\(place): \(element.label) \(element.frame)")
    }
  }

  private static func hasText(_ element: any XCUIElementSnapshot) -> Bool {
    // The color button has no text, and the button behind the selected values has none.
    if element.label.hasSuffix("Color picker") || element.label.hasSuffix("Choose a color") { return false }
    if element.elementType == .button, ["Channels", "Reviewers", "Farben"].contains(element.label) {
      return false
    }
    switch element.elementType {
    case .staticText, .button, .link: return !element.label.isEmpty
    case .textField, .textView, .searchField: return !(element.value as? String ?? "").isEmpty
    default: return false
    }
  }

  /// The WCAG contrast between the darkest and the lightest pixel in the middle of the element. The edges are left
  /// out, because the page around a button is not the background of its text.
  private func contrast(in picture: UIImage) -> Double {
    guard let image = picture.cgImage else { return 0 }
    let size = CGRect(x: 0, y: 0, width: image.width, height: image.height)
    let middle = size.insetBy(dx: min(size.width * 0.1, 8 * picture.scale), dy: size.height * 0.3)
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

extension UIImage {
  fileprivate func cropped(to frame: CGRect) -> UIImage? {
    let pixels = CGRect(
      x: frame.minX * scale, y: frame.minY * scale, width: frame.width * scale, height: frame.height * scale)
    return cgImage?.cropping(to: pixels).map { UIImage(cgImage: $0) }
  }
}
