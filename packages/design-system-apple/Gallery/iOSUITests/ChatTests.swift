import XCTest

final class ChatTests: GalleryTestCase {
  private var page: XCUIElement { app.scrollViews.firstMatch }
  private func text(_ value: String) -> XCUIElement { app.staticTexts[value].firstMatch }

  private func scroll(to element: XCUIElement) {
    // At the edge, because a thread scrolls its own messages.
    let edge = page.coordinate(withNormalizedOffset: CGVector(dx: 0.01, dy: 0.7))
    for _ in 0..<30 where !element.exists || !element.isHittable {
      edge.press(
        forDuration: 0.01, thenDragTo: edge.withOffset(CGVector(dx: 0, dy: -300)), withVelocity: .fast,
        thenHoldForDuration: 0.1)
    }
  }

  /// The keyboard on the screen starts a new line, and a hardware keyboard sends.
  func testSendWithReturn() {
    forEachStyle { style in
      show("MessageComposer", style: style)
      app.descendants(matching: .any)["Message"].firstMatch.tap()
      app.typeText("Hello\nAda")
      app.typeKey("\n", modifierFlags: [])
      XCTAssertTrue(text("Sent: Hello\nAda").waitForExistence(timeout: 5), style)
    }
  }

  /// The line of text is smaller than a target.
  func testAreaOfTheField() {
    show("MessageComposer", density: "dense")
    let field = app.descendants(matching: .any)["Message"].firstMatch
    field.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).withOffset(CGVector(dx: 0, dy: -20))
      .tap()
    app.typeText("Hi")
    XCTAssertEqual(field.value as? String, "Hi")
  }

  func testSendWithTheButton() {
    show("MessageComposer")
    let send = app.buttons["Send"].firstMatch
    XCTAssertFalse(send.isEnabled)
    app.descendants(matching: .any)["Message"].firstMatch.tap()
    app.typeText("Hello")
    send.tap()
    XCTAssertTrue(text("Sent: Hello").waitForExistence(timeout: 5))
    XCTAssertFalse(send.isEnabled)
  }

  func testSuggestions() {
    show("MessageComposer")
    let field = app.descendants(matching: .any)["Write @ to name a person"].firstMatch
    scroll(to: field)
    field.tap()
    app.typeText("Hi @")
    XCTAssertTrue(app.buttons["Bo Lind, Support"].firstMatch.waitForExistence(timeout: 5))
    app.typeText("m")
    XCTAssertTrue(app.buttons["Bo Lind, Support"].firstMatch.waitForNonExistence(timeout: 5))
    app.buttons["Mira Rao, Development"].firstMatch.tap()
    XCTAssertTrue(app.buttons["Mira Rao, Development"].firstMatch.waitForNonExistence(timeout: 5))
    let predicate = NSPredicate(format: "value == 'Hi @Mira '")
    XCTAssertTrue(app.descendants(matching: .any).matching(predicate).firstMatch.exists)
  }

  func testNewMessages() {
    show("ChatThread")
    let receive = app.buttons["Receive a message"].firstMatch
    scroll(to: receive)
    receive.tap()
    receive.tap()
    XCTAssertTrue(text("The next run starts.").waitForExistence(timeout: 5))
    let thread = app.scrollViews.containing(.staticText, identifier: "The next run starts.")
      .allElementsBoundByIndex
      .last!
    thread.swipeDown()
    receive.tap()
    let button = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'New messages'")).firstMatch
    XCTAssertTrue(button.waitForExistence(timeout: 5))
    button.tap()
    XCTAssertTrue(button.waitForNonExistence(timeout: 5))
  }

  func testMessageActions() {
    show("ChatThread")
    let message = text("The meeting is at ten.")
    scroll(to: message)
    message.press(forDuration: 1)
    app.buttons["Answer"].firstMatch.tap()
    XCTAssertTrue(text("Answer to: The meeting is at ten.").waitForExistence(timeout: 5))
  }

  func testPoll() {
    show("Poll")
    let vote = app.buttons["Vote"].firstMatch
    XCTAssertFalse(vote.isEnabled)
    app.descendants(matching: .any)["Saturday"].firstMatch.tap()
    vote.tap()
    XCTAssertTrue(text("7 votes").waitForExistence(timeout: 5))
    app.buttons["Change vote"].firstMatch.tap()
    XCTAssertTrue(vote.waitForExistence(timeout: 5))
    XCTAssertTrue(vote.isEnabled)
  }

  func testReactions() {
    show("Reactions")
    let party = app.descendants(matching: .any)["Party"].firstMatch
    party.tap()
    expect(party, value: "2")
    party.tap()
    expect(party, value: "1")
    app.buttons["Add a reaction"].firstMatch.tap()
    let eyes = app.buttons["Eyes"].firstMatch
    XCTAssertTrue(eyes.waitForExistence(timeout: 5))
    eyes.tap()
    XCTAssertTrue(
      app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Eyes' AND value == '1'"))
        .firstMatch.waitForExistence(timeout: 5))
  }

  func testEmojiSearch() {
    show("EmojiPicker")
    let field = app.textFields["Search"].firstMatch
    field.tap()
    app.typeText("forest")
    XCTAssertTrue(app.buttons["Smile"].firstMatch.waitForNonExistence(timeout: 5))
    app.buttons["Tree"].firstMatch.tap()
    XCTAssertTrue(text("Tree").waitForExistence(timeout: 5))
    field.tap()
    app.typeText("x")
    XCTAssertTrue(text("Nothing found").waitForExistence(timeout: 5))
  }

  func testVoiceRecorder() {
    show("VoiceRecorder")
    app.buttons["Record"].firstMatch.tap()
    let send = app.buttons["Send"].firstMatch
    XCTAssertTrue(send.waitForExistence(timeout: 5))
    app.buttons["Cancel"].firstMatch.tap()
    XCTAssertTrue(app.buttons["Record"].firstMatch.waitForExistence(timeout: 5))
    app.buttons["Aufnehmen"].firstMatch.tap()
    XCTAssertTrue(text("Das Mikrofon ist nicht verfügbar.").waitForExistence(timeout: 5))
    XCTAssertFalse(app.buttons["Senden"].firstMatch.isEnabled)
  }
}
