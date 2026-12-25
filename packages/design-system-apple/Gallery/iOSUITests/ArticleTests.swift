import XCTest

/// The pages with text, code, and Markdown.
@MainActor
final class ArticlePageTests: PageTestCase {
  func testProse() throws { try check("Prose") }
  func testCodeBlock() throws { try check("CodeBlock") }
  func testTerminalCodeBlock() throws { try check("TerminalCodeBlock") }
  func testMarkdown() throws { try check("Markdown") }
}

/// The controls inside of the text.
@MainActor
final class ArticleTests: GalleryTestCase {
  func testFiles() {
    show("CodeBlock")
    let tab = app.buttons["compose.yaml"].firstMatch
    if !tab.isHittable { app.scrollViews.firstMatch.swipeUp() }
    tab.tap()
    XCTAssertTrue(tab.isSelected)
    XCTAssertTrue(app.staticTexts.matching(contains("ports: [")).firstMatch.waitForExistence(timeout: 5))
  }

  /// A long line scrolls to the side.
  func testLongLine() {
    show("Prose", offset: 10_000)
    let code = app.staticTexts.matching(contains("curl https://pump")).firstMatch
    let left = code.frame.minX
    code.swipeLeft()
    XCTAssertLessThan(code.frame.minX, left - 20)
  }

  func testMarkdownLinks() {
    show("Markdown")
    let link = app.links["Theming"].firstMatch
    for _ in 0..<12 where !link.isHittable { app.scrollViews.firstMatch.swipeUp() }
    link.tap()
    XCTAssertTrue(app.staticTexts["Opened: /wiki/Theming"].waitForExistence(timeout: 5))
  }

  private func contains(_ text: String) -> NSPredicate { NSPredicate(format: "label CONTAINS %@", text) }
}
