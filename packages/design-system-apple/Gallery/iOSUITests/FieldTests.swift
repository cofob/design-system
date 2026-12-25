import XCTest

/// The fields that open a picker or change their own value.
final class FieldTests: GalleryTestCase {
  func testSelect() {
    forEachStyle { style in
      show("Select", style: style)
      app.buttons["Region"].firstMatch.tap()
      tap(app.buttons["North America"])
      expect(app.buttons["Region"], value: "North America", style)
    }
  }

  /// On an iPhone the options open in a sheet.
  func testLongSelect() {
    show("Select")
    let field = reveal(app.buttons["Week"].firstMatch)
    field.tap()
    let isSheet = app.navigationBars["Week"].waitForExistence(timeout: 2)
    XCTAssertEqual(isSheet, UIDevice.current.userInterfaceIdiom == .phone)
    tap(app.buttons["Week 3"])
    expect(field, value: "Week 3")
  }

  func testCombobox() {
    forEachStyle { style in
      show("Combobox", style: style)
      app.buttons["Framework"].firstMatch.tap()
      let search = app.searchFields.firstMatch
      XCTAssertTrue(search.waitForExistence(timeout: 5), style)
      // The keyboard is there without a tap.
      app.typeText("sv")
      tap(app.buttons["Svelte"])
      expect(app.buttons["Framework"].firstMatch, value: "Svelte", style)
    }
  }

  func testComboboxWithSeveralValues() {
    show("Combobox")
    app.buttons["Remove Email"].firstMatch.tap()
    XCTAssertFalse(app.buttons["Remove Email"].exists)
    app.buttons["Channels"].firstMatch.tap()
    tap(app.buttons["Slack"])
    tap(app.buttons["SMS"])
    tap(app.buttons["Done"])
    XCTAssertTrue(app.buttons["Remove SMS"].waitForExistence(timeout: 5))
    XCTAssertTrue(app.buttons["Remove Slack"].exists)
  }

  func testComboboxLoadsOptions() {
    show("Combobox")
    reveal(app.buttons["City"].firstMatch).tap()
    app.typeText("tar")
    tap(app.buttons["Tartu"])
    expect(app.buttons["City"].firstMatch, value: "Tartu")
    reveal(app.buttons["Person"].firstMatch).tap()
    XCTAssertTrue(app.staticTexts["Search is offline. Try again later."].waitForExistence(timeout: 5))
    app.buttons["Done"].tap()
  }

  func testListbox() {
    show("Listbox")
    app.buttons["Paris"].tap()
    XCTAssertTrue(app.buttons["Paris"].isSelected)
    XCTAssertFalse(app.buttons["Frankfurt"].isSelected)
    app.buttons["Noor"].tap()
    XCTAssertTrue(app.staticTexts["Selected: mira, noor"].waitForExistence(timeout: 2))
    reveal(app.buttons["February"]).tap()
    XCTAssertTrue(app.staticTexts["Opened: february"].waitForExistence(timeout: 2))
  }

  func testListboxKeys() {
    show("Listbox")
    app.buttons["Frankfurt"].tap()
    app.typeKey(.downArrow, modifierFlags: [])
    XCTAssertTrue(app.buttons["Paris"].isSelected)
    app.typeKey("t", modifierFlags: [])
    XCTAssertTrue(app.buttons["Tokyo"].isSelected)
  }

  func testTagsInput() {
    forEachStyle { style in
      show("TagsInput", style: style)
      app.textFields["Topics"].tap()
      app.typeText("Music,Food\n")
      XCTAssertTrue(app.buttons["Remove Food"].waitForExistence(timeout: 2), style)
      XCTAssertTrue(app.buttons["Remove Music"].exists, style)
      app.buttons["Remove Design"].tap()
      XCTAssertFalse(app.buttons["Remove Design"].exists, style)
      // A hardware keyboard removes the last value.
      app.textFields["Topics"].tap()
      app.typeKey(.delete, modifierFlags: [])
      XCTAssertFalse(app.buttons["Remove Food"].exists, style)
    }
  }

  func testTagsInputKeepsRejectedText() {
    show("TagsInput")
    let field = app.textFields["Invite people"]
    field.tap()
    app.typeText("mira,")
    XCTAssertEqual(field.value as? String, "mira")
    XCTAssertTrue(app.buttons["Remove Design"].exists)
    XCTAssertFalse(app.buttons["Remove mira"].exists)
  }

  func testDateField() {
    show("DateField")
    let field = app.buttons["Start date"]
    XCTAssertEqual(field.value as? String, "Choose a date")
    field.tap()
    XCTAssertTrue(app.datePickers.firstMatch.waitForExistence(timeout: 5))
    app.buttons["Done"].tap()
    XCTAssertNotEqual(field.value as? String, "Choose a date")
    field.tap()
    tap(app.buttons["Clear"])
    expect(field, value: "Choose a date")
  }

  func testTimeField() {
    show("TimeField")
    let field = app.buttons["Appointment"]
    field.tap()
    let minutes = app.pickerWheels.element(boundBy: 1)
    XCTAssertTrue(minutes.waitForExistence(timeout: 5))
    minutes.adjust(toPickerWheelValue: "45")
    app.buttons["Done"].tap()
    XCTAssertTrue((field.value as? String ?? "").contains(":45"), field.value as? String ?? "")
  }

  func testFileUpload() {
    show("FileUpload")
    app.buttons["Attachment"].firstMatch.tap()
    XCTAssertTrue(app.buttons["Photo library"].waitForExistence(timeout: 5))
    tap(app.buttons["Choose files"].firstMatch)
    // The file picker is another process.
    XCTAssertTrue(app.navigationBars.firstMatch.waitForExistence(timeout: 10))
    app.terminate()
    show("FileUpload")
    reveal(app.buttons["Retry video.mp4"]).tap()
    XCTAssertFalse(app.buttons["Retry video.mp4"].exists)
    reveal(app.buttons["Remove logo.png"]).tap()
    XCTAssertFalse(app.buttons["Remove logo.png"].exists)
  }

  func testColorField() {
    forEachStyle { style in
      show("ColorField", style: style)
      let field = app.textFields["Accent"]
      field.tap()
      clear(field)
      app.typeText("f00\n")
      expect(field, value: "#ff0000", style)
      // Text that is not a color goes back.
      field.tap()
      clear(field)
      app.typeText("red\n")
      expect(field, value: "#ff0000", style)
    }
    app.buttons["Accent: Color picker"].tap()
    XCTAssertTrue(app.buttons["Grid"].waitForExistence(timeout: 10))
    app.terminate()
  }

  func testPasswordInput() {
    forEachStyle { style in
      show("PasswordInput", style: style)
      let field = app.secureTextFields["Password"].firstMatch
      field.tap()
      app.typeText("secret")
      app.buttons["Show password"].firstMatch.tap()
      XCTAssertEqual(app.textFields["Password"].value as? String, "secret", style)
      app.typeText("1")
      XCTAssertEqual(app.textFields["Password"].value as? String, "secret1", style)
    }
  }

  func testSearchField() {
    show("SearchField")
    app.buttons["Clear order search"].tap()
    XCTAssertFalse(app.buttons["Clear order search"].exists)
    // The field has the focus after the button disappears.
    app.typeText("Noor")
    XCTAssertTrue(app.buttons["Clear order search"].exists)
  }

  func testTextarea() {
    forEachStyle { style in
      show("Textarea", style: style)
      app.textViews["Comment"].coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.9)).tap()
      app.typeText("One\nTwo")
      XCTAssertEqual(app.textViews["Comment"].value as? String, "One\nTwo", style)
    }
  }

  // MARK: Steps

  private func tap(_ element: XCUIElement, line: UInt = #line) {
    XCTAssertTrue(element.waitForExistence(timeout: 5), "\(element)", line: line)
    if element.exists { element.tap() }
  }

  private func expect(
    _ element: XCUIElement, value: String, _ message: String = "", line: UInt = #line
  ) {
    let predicate = NSPredicate(format: "value == %@", value)
    let result = XCTWaiter.wait(
      for: [XCTNSPredicateExpectation(predicate: predicate, object: element)], timeout: 5)
    XCTAssertEqual(result, .completed, "\(message) \(element.value ?? "")", line: line)
  }

  private func clear(_ field: XCUIElement) {
    let count = (field.value as? String ?? "").count
    field.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.5)).tap()
    app.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: count))
  }

  @discardableResult
  private func reveal(_ element: XCUIElement) -> XCUIElement {
    for _ in 0..<12 where !element.isHittable { app.scrollViews.firstMatch.swipeUp(velocity: .slow) }
    return element
  }
}
