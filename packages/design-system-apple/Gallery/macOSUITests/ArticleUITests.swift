import XCTest

/// The pages with text, code, and Markdown.
@MainActor
final class ArticleUITests: GalleryTestCase {
  func testProseAudit() throws { try audit("Prose") }
  func testCodeBlockAudit() throws { try audit("CodeBlock") }
  func testTerminalCodeBlockAudit() throws { try audit("TerminalCodeBlock") }
  func testMarkdownAudit() throws { try audit("Markdown") }

  func testFiles() {
    open("CodeBlock", style: "cofob")
    let tab = app.buttons["compose.yaml"].firstMatch
    reveal(tab)
    tab.click()
    XCTAssertTrue(tab.isSelected)
    XCTAssertTrue(
      app.staticTexts.matching(NSPredicate(format: "value CONTAINS 'ports: ['")).firstMatch
        .waitForExistence(timeout: 5))
  }

  func testMarkdownLinks() {
    open("Markdown", style: "cofob")
    let link = app.links["Theming"].firstMatch
    reveal(link)
    link.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).click()
    XCTAssertTrue(text("Opened: /wiki/Theming").waitForExistence(timeout: 5))
  }

  func testMarkdownScrollsToAHeading() {
    open("Markdown", style: "cofob")
    let guide = app.scrollViews["Guide"].firstMatch
    // The table of contents has a link with the same name. This one is at the end of the text.
    let link = guide.links["Install"].firstMatch
    reveal(guide)
    // The heading is then a little above the visible part.
    guide.scroll(byDeltaX: 0, deltaY: -1000)
    let heading = guide.staticTexts["Install"].firstMatch
    let top = heading.frame.minY
    link.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).click()
    let isVisible = NSPredicate { _, _ in heading.frame.minY > top && heading.frame.minY >= guide.frame.minY }
    wait(for: [XCTNSPredicateExpectation(predicate: isVisible, object: nil)], timeout: 5)
  }
}
