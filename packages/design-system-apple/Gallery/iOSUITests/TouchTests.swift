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
        XCTAssertEqual(control.value as? String, index.isMultiple(of: 2) ? "1" : "0", "\(style) \(point)")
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
      XCTAssertEqual(field.value as? String, "a", style)
    }
  }
}
