import XCTest

/// A press on the edge of the area reaches the control.
final class TouchTests: GalleryTestCase {
  /// A press on the switch, on its label, or on the edge of the area changes it one time.
  func testSwitch() {
    forEachStyle { style in
      show("Switch", style: style, density: "dense")
      let control = app.switches["Build notifications"]
      let track = style == "cofob" ? 0.05 : 0.95
      let points = [(track, 0.5), (track, 0.04), (track, 0.96), (style == "cofob" ? 0.9 : 0.05, 0.5)]
      for (index, point) in points.enumerated() {
        control.coordinate(withNormalizedOffset: CGVector(dx: point.0, dy: point.1)).tap()
        expect(control, value: index.isMultiple(of: 2) ? "1" : "0", "\(style) \(point)")
      }
    }
  }

  func testButton() {
    forEachStyle { style in
      show("TextField", style: style, density: "dense")
      let button = app.buttons["Confirm"]
      while !button.isHittable { app.scrollViews.firstMatch.swipeUp(velocity: .slow) }
      let position = button.frame.minY
      button.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.04)).tap()
      // The error above the button moves it down.
      XCTAssertGreaterThan(button.frame.minY, position, style)
    }
  }

  func testTextField() {
    forEachStyle { style in
      show("TextField", style: style, density: "dense")
      let field = app.textFields["Name"].firstMatch
      field.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.04)).tap()
      app.typeText("a")
      expect(field, value: "a", style)
    }
  }

  /// The arrow keys need Full Keyboard Access, which a test cannot turn on.
  func testSplitter() {
    show("Splitter")
    let line = app.otherElements["Resize Notes"].firstMatch
    let start = line.frame.midX
    drag(line, by: -60)
    XCTAssertEqual(line.frame.midX, start - 60, accuracy: 4)
    line.doubleTap()
    XCTAssertEqual(line.frame.midX, start, accuracy: 1)
  }

  /// The header of an iPad is 44 pt high, and the titles sort at its edges too.
  func testTableSortHeader() throws {
    try XCTSkipUnless(UIDevice.current.userInterfaceIdiom == .pad, "An iPhone has no header.")
    for style in ["cofob", "system"] {
      show("TableSortHeader", style: style, density: "dense")
      let header = app.buttons["Size"].firstMatch.frame
      let sizes = app.staticTexts.matching(NSPredicate(format: "label ENDSWITH ' KB'"))
      func tap(_ x: Double, _ y: Double, first: String) {
        app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: header.midY + y)).tap()
        let row = sizes.element(boundBy: 0)
        XCTAssertTrue(
          row.wait(for: \.label, toEqual: first, timeout: 5),
          "\(style) \(x) \(y): \(row.label) and not \(first)")
      }
      tap(header.maxX - 10, -20, first: "12 KB")
      tap(header.maxX - 10, 20, first: "840 KB")
      tap(header.midX + 20, 0, first: "12 KB")
      tap(header.minX + 10, 20, first: "12 KB")
      tap(header.minX + 10, -20, first: "310 KB")
    }
  }

  private func drag(_ element: XCUIElement, by distance: Double) {
    let center = element.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
    center.press(
      forDuration: 0.1, thenDragTo: center.withOffset(CGVector(dx: distance, dy: 0)), withVelocity: .slow,
      thenHoldForDuration: 0.1)
  }

  /// On an iPhone the name of the row is next to its checkbox.
  func testTableCheckbox() {
    show("TableCheckbox")
    let checkbox = app.switches["Select Ada"].firstMatch
    app.staticTexts["Ada"].firstMatch.tap()
    let isPhone = UIDevice.current.userInterfaceIdiom == .phone
    expect(checkbox, value: isPhone ? "1" : "0")
  }
}
