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
            XCTAssertFalse(overlap.width > 0.5 && overlap.height > 0.5, "\(place) covers \(other.label) \(other.frame)")
          }
        }
      }
    }
  }

  /// A press on the edge of the area reaches the control.
  func testEdgeOfTarget() {
    for style in Self.styles {
      let app = open("Switch", style: style, density: "dense")
      let control = app.switches["Build notifications"]
      control.coordinate(withNormalizedOffset: CGVector(dx: style == "cofob" ? 0.5 : 0.95, dy: 0.04)).tap()
      XCTAssertEqual(control.value as? String, "1", style)
    }
    let page = open("Button", style: "system", density: "dense")
    let button = page.scrollViews.firstMatch.buttons["Upload"]
    XCTAssertTrue(button.isEnabled)
    button.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.04)).tap()
    XCTAssertFalse(button.isEnabled)
    let app = open("TextField", density: "dense")
    app.textFields["Name"].firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.04)).tap()
    app.typeText("a")
    XCTAssertEqual(app.textFields["Name"].firstMatch.value as? String, "a")
  }
}
