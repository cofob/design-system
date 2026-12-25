import XCTest

/// The checks of a page that need no knowledge of its component: the targets, the contrast, and the accessibility
/// audit of the OS.
class PageTestCase: GalleryTestCase {
  func check(_ page: String) throws {
    try forEachStyle { style in
      try checkNormalText(page, style: style)
      try checkLargestText(page, style: style)
    }
  }

  func checkNormalText(_ page: String, style: String) throws {
    fixedTexts = [:]
    for density in ["comfortable", "compact", "dense"] {
      show(page, style: style, density: density)
      try checkTargets("\(page) \(style) \(density)")
    }
    // The contrast audit reports black text on white. The pixels decide.
    // For the normal text it only guesses which text the largest size clips. The check of the largest text sees it.
    try audit(page, style: style, for: .all.subtracting([.contrast, .textClipped]))
    try forEachPart(page, style: style, isDark: true) { offset, elements, _ in
      checkContrast(of: elements, "\(page) \(style) dark at \(offset)")
    }
  }

  func checkLargestText(_ page: String, style: String) throws {
    try audit(page, style: style, hasLargestText: true, for: .textClipped)
    XCTAssertEqual(fixedTexts.keys.sorted(), [], "\(page) \(style): texts with a fixed size")
    show(page, style: style, hasLargestText: true)
    try checkTargets("\(page) \(style) largest text")
  }

  /// The heights of the texts that do not grow. The audit reports this for texts in a list too, so the heights with
  /// the largest text decide.
  private var fixedTexts: [String: CGFloat] = [:]

  private var isPad: Bool { UIDevice.current.userInterfaceIdiom == .pad }

  // MARK: Targets

  /// WCAG has no size for a link in a sentence.
  private static let linksInText = [
    "installation guide", "terms of use", "July report", "https://example.com/",
  ]

  /// The area of each control has at least 44 pt, and areas of neighbors do not overlap. Attached buttons share a
  /// border of 1 pt. The frame is rounded to pixels.
  private func checkTargets(_ place: String) throws {
    let hasText = ["Prose", "Markdown", "RichTextEditor", "TerminalCodeBlock"].contains {
      place.hasPrefix($0)
    }
    let controls = try controls().filter { !hasText || $0.elementType != .link }
    for (index, control) in controls.enumerated() where !Self.linksInText.contains(control.label) {
      let text = "\(place), \(control.label): \(control.frame)"
      // The compact date picker of the OS always has this height.
      let isDatePicker = ["Date Picker", "Time Picker"].contains(control.label)
      // The OS reports only the lines of a field that grows. ChatTests taps the area around them.
      let isComposer =
        [.textField, .textView].contains(control.elementType)
        && ["ChatThread", "MessageComposer"].contains { place.hasPrefix($0) }
      XCTAssertGreaterThanOrEqual(
        control.frame.height, isComposer ? 17.9 : isDatePicker ? 33.9 : 43.6, text)
      XCTAssertGreaterThanOrEqual(control.frame.width, 43.6, text)
      for other in controls.dropFirst(index + 1) {
        // This button is above the messages.
        if [control.label, other.label].contains("Latest messages") { continue }
        // The OS reports the complete header for each title of a table with two columns. TouchTests taps the areas.
        if isPad, place.hasPrefix("TableSortHeader"), Set([control.label, other.label]) == ["Name", "Size"] {
          continue
        }
        let overlap = control.visibleFrame.intersection(other.visibleFrame)
        XCTAssertFalse(
          overlap.width > 1.1 && overlap.height > 1.1, "\(text) covers \(other.label) \(other.frame)")
      }
    }
  }

  private struct Control {
    let label: String
    let elementType: XCUIElement.ElementType
    let frame: CGRect
    /// Without the part that a scroll view inside of the page cuts.
    let visibleFrame: CGRect
  }

  /// The innermost controls with a label.
  private func controls() throws -> [Control] {
    func find(in element: any XCUIElementSnapshot, area: CGRect) -> [Control] {
      let area = element.elementType == .scrollView ? area.intersection(element.frame) : area
      let inner = element.children.flatMap { find(in: $0, area: area) }
      let types: [XCUIElement.ElementType] = [
        .button, .switch, .toggle, .textField, .secureTextField, .searchField, .textView, .slider, .link,
        .popUpButton, .menuButton, .datePicker, .colorWell, .stepper, .radioButton, .checkBox,
      ]
      let isControl = types.contains(element.elementType) && !element.label.isEmpty
      guard inner.isEmpty && isControl else { return inner }
      return [
        Control(
          label: element.label, elementType: element.elementType, frame: element.frame,
          visibleFrame: element.frame.intersection(area))
      ]
    }
    // The page itself is longer than its frame.
    return try app.scrollViews.firstMatch.snapshot().children.flatMap { find(in: $0, area: .infinite) }
  }

  // MARK: Parts of the page

  /// Scrolls so that each element is complete in one part of the page.
  private func forEachPart(
    _ page: String, style: String, isDark: Bool = false, hasLargestText: Bool = false,
    _ body: (Int, [any XCUIElementSnapshot], CGRect) throws -> Void
  ) throws {
    /// - Parameter list: The visible part of a list on the page, which hides its other rows.
    func leaves(_ element: any XCUIElementSnapshot, in list: CGRect? = nil) -> [any XCUIElementSnapshot] {
      // The segments of a disabled picker report that they are enabled.
      if element.children.isEmpty || !element.isEnabled {
        return list?.contains(element.frame) ?? true ? [element] : []
      }
      let isList = [.scrollView, .table, .collectionView].contains(element.elementType)
      let area = isList ? element.frame.intersection(list ?? element.frame) : list
      return element.children.flatMap { leaves($0, in: area) }
    }
    var next = 0
    var last = -1
    while true {
      let offset = show(page, style: style, isDark: isDark, hasLargestText: hasLargestText, offset: next)
      guard offset > last else { return }
      last = offset
      let scrollView = try app.scrollViews.firstMatch.snapshot()
      let elements = scrollView.children.flatMap { leaves($0) }
      let visible = scrollView.frame
      try body(offset, elements.filter { visible.contains($0.frame) }, visible)
      let hidden = elements.map(\.frame).filter { $0.maxY > visible.maxY + 0.5 && $0.height < visible.height }
      guard let top = hidden.map(\.minY).min() else { return }
      next = offset + Int(top - visible.minY)
    }
  }

  /// The pages with large headings and articles.
  private var completeTexts: Set<String> {
    ["PostCard", "LatestPostCard", "SearchResultCard", "Prose", "Markdown"]
  }

  // MARK: Audit

  private func audit(
    _ page: String, style: String, hasLargestText: Bool = false, for audit: XCUIAccessibilityAuditType
  ) throws {
    var types = audit
    try forEachPart(page, style: style, hasLargestText: hasLargestText) { offset, elements, visible in
      if hasLargestText {
        for element in elements where element.frame.height > 1.5 * (fixedTexts[element.label] ?? .infinity) {
          fixedTexts[element.label] = nil
        }
      } else {
        checkContrast(of: elements, "\(page) \(style) light at \(offset)")
      }
      let hasTableHeader =
        isPad
        && (page.hasPrefix("Table") || ["StatusIndicator", "ContextMenu"].contains(page))
      try runAudit(types) { issue in
        let place = "\(page) \(style)\(hasLargestText ? " largest text" : "") at \(offset)"
        guard let element = issue.element else {
          // The slider of a chart has the values, and its axes are hidden.
          if page == "LineChart", issue.auditType == .elementDetection { return true }
          // The value next to a slider and the labels in a column are hidden, because the control has the same text.
          // The audit does not say which text of the description list it means. All of them are elements.
          if ["Slider", "FieldList", "FieldLayout", "FieldRow", "DescriptionList"].contains(page),
            issue.auditType == .elementDetection
          {
            return true
          }
          // On the iPad the same applies to the cells of a table.
          if self.isPad, page == "Table", issue.auditType == .elementDetection { return true }
          // The header of a stock table on the iPad. The audit takes the titles that do not sort for controls too.
          if hasTableHeader, issue.auditType == .dynamicType { return true }
          if hasTableHeader, page != "TableSortHeader", issue.auditType == .hitRegion { return true }
          // The audit does not say which row it means. In the pictures all rows grow.
          if ["List", "ChatThread"].contains(page), issue.auditType == .dynamicType { return true }
          self.attach(self.app.screenshot().image, name: place)
          XCTFail("\(place): \(issue.detailedDescription)")
          return true
        }
        // With the largest text only the last messages of a thread are visible. In the pictures all of them grow.
        if page == "ChatThread", issue.auditType == .dynamicType { return true }
        let frame = element.frame
        // The edge of the screen cuts the element. It is complete in another part.
        if frame.minY < visible.minY || frame.maxY > visible.maxY, frame.height < visible.height {
          return true
        }
        if self.isAllowed(issue.auditType, element) { return true }
        // The audit reports texts with several lines and an own line height. The pictures show them complete.
        if issue.auditType == .textClipped, self.completeTexts.contains(page) { return true }
        if issue.auditType == .dynamicType, !element.label.isEmpty {
          self.fixedTexts[element.label] = frame.height
          return true
        }
        XCTFail(
          "\(place): \(issue.compactDescription) \(element.label) type \(element.elementType.rawValue) "
            + "\(frame) \(issue.detailedDescription)")
        return true
      }
      // Text that the edge cuts is reported as text without an element.
      types.remove(.elementDetection)
    }
  }

  /// On a slow Mac the audit can end with a timeout. The limit is for all types together, so each type then runs alone.
  private func runAudit(
    _ types: XCUIAccessibilityAuditType, _ handler: @escaping (XCUIAccessibilityAuditIssue) throws -> Bool
  ) throws {
    do {
      try app.performAccessibilityAudit(for: types, handler)
    } catch let error as NSError where error.code == -56 {
      // The app still works on the old audit.
      restart()
      let all: [XCUIAccessibilityAuditType] = [
        .elementDetection, .hitRegion, .sufficientElementDescription, .dynamicType, .textClipped, .trait,
      ]
      for type in all where types.contains(type) {
        try app.performAccessibilityAudit(for: type, handler)
      }
    }
  }

  /// The findings that are not problems, each with its reason.
  private func isAllowed(_ type: XCUIAccessibilityAuditType, _ element: XCUIElement) -> Bool {
    switch type {
    case .textClipped:
      // The text of a field with one line scrolls, and the name of a circular progress is not visible. The audit reports
      // "Off" at each size, but the pictures of the largest text show it complete. The same applies to "Notes on web
      // design", "Release notes", the rows of the sidebar, and "B" with the name "Bold". The texts at the end are the
      // examples with a number of lines. "heart" and "fox" are the names of emoji in a text, which have no letters.
      [.textField, .secureTextField, .progressIndicator, .activityIndicator].contains(element.elementType)
        || ["Off", "Bold", "Notes on web design", "Release notes", "Overview", "Inbox", "Members"].contains(
          element.label)
        || element.label.hasSuffix(" heart") || element.label == "The fox is in the garden."
        || ["Moving a photo archive", "The new version starts faster", "The drawings are ready"].contains {
          element.label.hasPrefix($0)
        }
    case .hitRegion:
      // A spinner and the meter without a text are not controls.
      [.activityIndicator, .progressIndicator].contains(element.elementType)
        || element.label.hasPrefix("Battery")
        // The name in a message. The whole message opens the menu.
        || element.elementType == .staticText && ["Mira", "Jonas"].contains(element.label)
    case .dynamicType:
      // The slider of this example sets the size. The initials of an avatar have its size.
      // With the largest text only the last lines of a log are visible.
      element.label == "Field notes" || element.label.count <= 2
        || ["Copied file", "Checked page", "> npm", "Built 214", "The image cover"].contains {
          element.label.hasPrefix($0)
        }
    case .sufficientElementDescription:
      // Addresses, prices, names of files, and a short message.
      [
        "Good.", "example.com/field-notes", "https://example.com/", "relay-01.example.com", "relay:2.4.0",
        "src/main.ts", "v24.11.0",
      ]
      .contains(element.label)
        || element.label.wholeMatch(
          of: /€?[\d.,]+%?|[A-Za-z]+\.(css|csv|jpg|js|json|md|mp3|pdf|png|ts|tsx|yaml)/) != nil
    default: false
    }
  }

  // MARK: Contrast

  /// Measures the contrast of each text. WCAG has no contrast rule for a disabled control. ThemeTests checks the
  /// labels of switches.
  private func checkContrast(of elements: [any XCUIElementSnapshot], _ place: String) {
    let picture = app.screenshot().image
    var hasProblem = false
    for element in elements where element.isEnabled && Self.hasText(element) {
      guard let part = picture.cropped(to: element.frame) else { continue }
      let contrast = contrast(in: part)
      XCTAssertGreaterThanOrEqual(contrast, 4.5, "\(place): \(element.label) \(element.frame)")
      hasProblem = hasProblem || contrast < 4.5
    }
    if hasProblem { attach(picture, name: place) }
  }

  private func attach(_ picture: UIImage, name: String) {
    let attachment = XCTAttachment(image: picture)
    attachment.name = name
    attachment.lifetime = .keepAlways
    add(attachment)
  }

  private static func hasText(_ element: any XCUIElementSnapshot) -> Bool {
    // Less than a pixel of these signs has the full color.
    if [".", "/", "…"].contains(element.label) { return false }
    // The OS draws the header and the number of this sidebar.
    if ["Start", "12"].contains(element.label) { return false }
    // Buttons with an emoji.
    if ["Smile", "Laugh", "Thumbs up", "Tree", "Sun", "Eyes", "Party", "Red heart"].contains(element.label) {
      return false
    }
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
    let middle = contrast(
      in: image, size.insetBy(dx: min(size.width * 0.1, 8 * picture.scale), dy: size.height * 0.3))
    // The text of a high element, such as a day of a calendar, can be above its middle.
    return middle > 1
      ? middle : contrast(in: image, size.insetBy(dx: 4 * picture.scale, dy: 4 * picture.scale))
  }

  private func contrast(in image: CGImage, _ area: CGRect) -> Double {
    guard let part = image.cropping(to: area) else { return 0 }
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
