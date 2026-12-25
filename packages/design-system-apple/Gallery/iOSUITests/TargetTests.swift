import XCTest

/// The area of each control has at least 44 pt at each density, and areas of neighbors do not overlap.
final class TargetTests: GalleryTestCase {
  func testButton() throws { try check("Button") }
  func testSwitch() throws { try check("Switch") }
  func testTextField() throws { try check("TextField") }

  private func check(_ page: String) throws {
    for style in Self.styles {
      for density in ["comfortable", "compact", "dense"] {
        let controls = try controls(in: open(page, style: style, density: density))
        XCTAssertFalse(controls.isEmpty)
        for (index, control) in controls.enumerated() {
          let place = "\(control.label), \(style), \(density): \(control.frame)"
          XCTAssertGreaterThanOrEqual(control.frame.height, 43.9, place)
          XCTAssertGreaterThanOrEqual(control.frame.width, 43.9, place)
          for other in controls.dropFirst(index + 1) {
            let overlap = control.frame.intersection(other.frame)
            XCTAssertFalse(
              overlap.width > 0.5 && overlap.height > 0.5, "\(place) covers \(other.label) \(other.frame)")
          }
        }
      }
    }
  }

  /// A press on the switch, on its label, or on the edge of the area changes it one time.
  func testAreaOfSwitch() {
    for style in Self.styles {
      let control = open("Switch", style: style, density: "dense").switches["Build notifications"]
      let track = style == "cofob" ? 0.05 : 0.95
      let points = [(track, 0.5), (track, 0.04), (track, 0.96), (style == "cofob" ? 0.9 : 0.05, 0.5)]
      for (index, point) in points.enumerated() {
        control.coordinate(withNormalizedOffset: CGVector(dx: point.0, dy: point.1)).tap()
        XCTAssertEqual(control.value as? String, index.isMultiple(of: 2) ? "1" : "0", "\(style) \(point)")
      }
    }
  }

  func testAreaOfButton() {
    for style in Self.styles {
      let app = open("TextField", style: style, density: "dense")
      let button = app.buttons["Confirm"]
      while !button.isHittable { app.scrollViews.firstMatch.swipeUp(velocity: .slow) }
      let position = button.frame.minY
      button.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.04)).tap()
      // The error above the button moves it down.
      XCTAssertGreaterThan(button.frame.minY, position, style)
    }
  }

  func testAreaOfTextField() {
    for style in Self.styles {
      let app = open("TextField", style: style, density: "dense")
      let field = app.textFields["Name"].firstMatch
      field.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.04)).tap()
      app.typeText("a")
      XCTAssertEqual(field.value as? String, "a", style)
    }
  }
}
