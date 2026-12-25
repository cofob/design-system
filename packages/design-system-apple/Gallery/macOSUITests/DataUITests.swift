import XCTest

/// Text, lists, and the parts that open.
@MainActor
final class DataUITests: GalleryTestCase {
  func testKbdAudit() throws { try audit("Kbd") }
  func testBreadcrumbsAudit() throws { try audit("Breadcrumbs") }
  func testDescriptionListAudit() throws { try audit("DescriptionList") }
  func testListAudit() throws { try audit("List") }
  func testDisclosureAudit() throws { try audit("Disclosure") }
  func testAccordionAudit() throws { try audit("Accordion") }

  func testBreadcrumbsKeyboard() throws {
    try requireKeyboardNavigation()
    open("Breadcrumbs", style: "cofob")
    XCTAssertTrue(reaches("Guides", in: app.links))
    press(.space)
    XCTAssertEqual(openedLinks, 1)
  }

  /// The row is a link, except for the button at its end.
  func testListRow() {
    for style in ["cofob", "system"] {
      open("List", style: style)
      let remove = app.buttons["Remove Alan Turing"].firstMatch
      reveal(remove)
      remove.click()
      XCTAssertTrue(remove.waitForNonExistence(timeout: 5), style)
      XCTAssertEqual(openedLinks, 0, style)
      let link = app.links["infra, Servers and DNS"].firstMatch
      reveal(link)
      link.click()
      XCTAssertEqual(openedLinks, 1, style)
    }
  }

  func testListKeyboard() throws {
    try requireKeyboardNavigation()
    open("List", style: "cofob")
    XCTAssertTrue(reaches("infra, Servers and DNS", in: app.links))
    press(.space)
    XCTAssertEqual(openedLinks, 1)
  }

  func testDisclosure() {
    for style in ["cofob", "system"] {
      open("Disclosure", style: style)
      XCTAssertTrue(text("Faster search and fewer requests.").exists, style)
      XCTAssertFalse(text("Built 42 pages in 3 seconds.").exists, style)
      app.buttons["Show log"].click()
      XCTAssertTrue(text("Built 42 pages in 3 seconds.").waitForExistence(timeout: 5), style)
    }
  }

  func testDisclosureKeyboard() throws {
    try requireKeyboardNavigation()
    open("Disclosure", style: "cofob")
    let content = text("Node.js 24 and 2 GB of memory.")
    XCTAssertTrue(reaches("System requirements", in: app.disclosureTriangles))
    press(.space)
    XCTAssertTrue(content.waitForExistence(timeout: 5))
    press(.space)
    XCTAssertTrue(content.waitForNonExistence(timeout: 5))
  }

  /// One part closes when another one opens.
  func testAccordionKeyboard() throws {
    try requireKeyboardNavigation()
    open("Accordion", style: "cofob")
    let first = text("Yes. It includes one project.")
    XCTAssertTrue(reaches("Is there a free plan?", in: app.disclosureTriangles))
    press(.space)
    XCTAssertTrue(first.waitForExistence(timeout: 5))
    press(.tab)
    press(.space)
    XCTAssertTrue(text("Yes, as Markdown or HTML.").waitForExistence(timeout: 5))
    XCTAssertTrue(first.waitForNonExistence(timeout: 5))
  }

  func testTableAudit() throws { try audit("Table") }
  func testTableSortHeaderAudit() throws { try audit("TableSortHeader") }
  func testTableSelectionAudit() throws { try audit("TableSelection") }
  func testTableCheckboxAudit() throws { try audit("TableCheckbox") }
  func testTableSkeletonAudit() throws { try audit("TableSkeleton") }
  func testTableEmptyAudit() throws { try audit("TableEmpty") }

  /// The accessibility tree of the Mac has a stock `Table` as an outline.
  private func table(_ name: String) -> XCUIElement {
    let table = app.outlines[name].firstMatch
    XCTAssertTrue(table.waitForExistence(timeout: 5), name)
    return table
  }

  private func firstRow(_ table: XCUIElement) -> String { "\(table.staticTexts.firstMatch.value ?? "")" }

  /// A click on the header sorts, and a second one changes the direction.
  func testTableSort() {
    for style in ["cofob", "system"] {
      open("TableSortHeader", style: style)
      let table = table("Files")
      // For the hit test of the accessibility tree, the table is above its header.
      let size = app.buttons["Size"].firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
      XCTAssertEqual(firstRow(table), "notes.md", style)
      size.click()
      XCTAssertEqual(firstRow(table), "notes.md", style)
      size.click()
      XCTAssertEqual(firstRow(table), "photo.jpg", style)
    }
  }

  /// The arrow keys move the selection, and Shift adds rows. The buttons above the table use it.
  func testTableSelectionKeyboard() {
    open("TableSelection", style: "cofob")
    let table = table("Branches")
    table.staticTexts["search"].firstMatch.click()
    XCTAssertTrue(text("1 selected").waitForExistence(timeout: 5))
    app.typeKey(.downArrow, modifierFlags: .shift)
    XCTAssertTrue(text("2 selected").waitForExistence(timeout: 5))
    app.buttons["Delete"].click()
    XCTAssertTrue(text("0 selected").waitForExistence(timeout: 5))
    XCTAssertEqual(values(of: table.staticTexts), ["upload"])
  }

  func testTableCheckbox() {
    open("TableCheckbox", style: "cofob")
    let all = app.checkBoxes["Select all members"].firstMatch
    XCTAssertTrue(all.waitForExistence(timeout: 5))
    app.checkBoxes["Select Ada"].firstMatch.click()
    XCTAssertTrue(hasValue("2", all))
    all.click()
    XCTAssertTrue(hasValue("1", app.checkBoxes["Select Grace"].firstMatch))
    XCTAssertTrue(hasValue("0", app.checkBoxes["Select Linus"].firstMatch))
  }

  func testTreeAudit() throws { try audit("Tree") }

  private func row(_ name: String, in tree: XCUIElement) -> XCUIElement {
    tree.descendants(matching: .any).matching(NSPredicate(format: "label == %@", name)).firstMatch
  }

  private func openTree(_ name: String, style: String = "cofob") -> XCUIElement {
    open("Tree", style: style)
    let tree = app.outlines[name].firstMatch
    XCTAssertTrue(tree.waitForExistence(timeout: 5))
    reveal(tree)
    return tree
  }

  /// Right opens an item and goes to its first child. Left goes to the parent and closes it.
  func testTreeKeyboard() {
    for style in ["cofob", "system"] {
      let tree = openTree("Regions", style: style)
      row("Europe", in: tree).click()
      press(.rightArrow)
      XCTAssertTrue(row("Paris", in: tree).waitForExistence(timeout: 5), style)
      press(.rightArrow)
      press(.leftArrow)
      press(.leftArrow)
      XCTAssertTrue(row("Paris", in: tree).waitForNonExistence(timeout: 5), style)
    }
  }

  func testTreeOpen() {
    let tree = openTree("Scene")
    row("Camera", in: tree).doubleClick()
    XCTAssertTrue(text("Open Camera").waitForExistence(timeout: 5))
    press(.downArrow)
    press(.return)
    XCTAssertTrue(text("Open Lamp").waitForExistence(timeout: 5))
    row("Camera", in: tree).rightClick()
    // The Window menu has an item with the same title.
    app.menuItems.matching(NSPredicate(format: "title == 'Center' AND identifier != '_zoomCenter:'"))
      .firstMatch
      .click()
    XCTAssertTrue(text("Center Camera").waitForExistence(timeout: 5))
  }

  func testTreeRename() {
    let tree = openTree("Chapters")
    let field = tree.textFields["New title"].firstMatch
    app.buttons["Rename"].click()
    XCTAssertTrue(field.waitForExistence(timeout: 5))
    app.typeText("7\r")
    XCTAssertTrue(row("7", in: tree).waitForExistence(timeout: 5))
    // The list has the focus again.
    press(.F2)
    XCTAssertTrue(field.waitForExistence(timeout: 5))
    app.typeText("8")
    press(.escape)
    XCTAssertTrue(field.waitForNonExistence(timeout: 5))
    XCTAssertTrue(row("7", in: tree).exists)
  }

  func testTreeMove() {
    let tree = openTree("Project")
    let sketch = row("sketch.png", in: tree)
    sketch.click()
    app.typeKey(.downArrow, modifierFlags: .option)
    let isBelow = NSPredicate { _, _ in sketch.frame.minY > self.row("colors.json", in: tree).frame.minY }
    expectation(for: isBelow, evaluatedWith: nil)
    waitForExpectations(timeout: 5)
    sketch.press(
      forDuration: 0.5, thenDragTo: row("Texts", in: tree), withVelocity: .slow, thenHoldForDuration: 0.5)
    let isInTexts = NSPredicate { _, _ in sketch.frame.minY > self.row("Texts", in: tree).frame.minY }
    expectation(for: isInTexts, evaluatedWith: nil)
    waitForExpectations(timeout: 5)
  }
}
