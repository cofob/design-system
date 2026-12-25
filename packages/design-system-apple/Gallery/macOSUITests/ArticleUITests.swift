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
    let link = app.links["Install"].firstMatch
    reveal(link)
    link.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).click()
    let isAtTheTop = NSPredicate { _, _ in self.text("Install").frame.minY < self.page.frame.minY + 120 }
    expectation(for: isAtTheTop, evaluatedWith: nil)
    waitForExpectations(timeout: 5)
  }
}
