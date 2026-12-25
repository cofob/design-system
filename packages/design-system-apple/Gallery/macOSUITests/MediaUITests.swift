import XCTest

/// The editor and the players. The sample video has no sound, and the audio is muted before it plays.
@MainActor
final class MediaUITests: GalleryTestCase {
  func testRichTextEditorAudit() throws { try audit("RichTextEditor") }
  func testAudioPlayerAudit() throws { try audit("AudioPlayer") }
  func testVideoPlayerAudit() throws { try audit("VideoPlayer") }
  func testAsciinemaPlayerAudit() throws { try audit("AsciinemaPlayer") }

  func testEditor() {
    open("RichTextEditor", style: "cofob")
    let editor = app.textViews["Plan"].firstMatch
    reveal(editor)
    editor.click()
    app.typeKey("a", modifierFlags: .command)
    app.typeText("Text")
    app.typeKey("a", modifierFlags: .command)
    app.typeKey("b", modifierFlags: .command)
    XCTAssertTrue(contains("**Text**").waitForExistence(timeout: 5))
    app.typeKey("z", modifierFlags: .command)
    app.typeKey("z", modifierFlags: .command)
    XCTAssertTrue(contains("## Release plan").waitForExistence(timeout: 5))
  }

  /// The value of a stock slider is its number: the volume from 0 to 1, and the seconds.
  func testAudio() {
    open("AudioPlayer", style: "cofob")
    app.buttons["Mute audio"].firstMatch.click()
    XCTAssertTrue(hasValue("0", app.sliders["Volume"].firstMatch))
    app.buttons["Play audio"].firstMatch.click()
    XCTAssertTrue(app.buttons["Pause audio"].firstMatch.waitForExistence(timeout: 5))
    XCTAssertTrue(app.buttons["Pause audio"].firstMatch.waitForNonExistence(timeout: 10))
    let position = Double("\(app.sliders["Playback position"].firstMatch.value ?? "")") ?? 0
    XCTAssertEqual(position, 2, accuracy: 0.1)
  }

  func testVideo() {
    open("VideoPlayer", style: "cofob")
    app.buttons["Play video"].firstMatch.click()
    let pause = app.buttons["Pause video"].firstMatch
    XCTAssertTrue(pause.waitForExistence(timeout: 5))
    XCTAssertTrue(pause.waitForNonExistence(timeout: 10))
    XCTAssertTrue(app.sliders["Playback position"].firstMatch.exists)
  }

  func testVideoKeyboard() throws {
    try requireKeyboardNavigation()
    open("VideoPlayer", style: "cofob")
    XCTAssertTrue(reaches("Play video", in: app.buttons))
    press(.space)
    // The focus stays in the player.
    let play = app.buttons.matching(
      NSPredicate(format: "label IN {'Play video', 'Pause video'} AND hasKeyboardFocus == true"))
    XCTAssertTrue(play.firstMatch.waitForExistence(timeout: 5))
    app.typeText("m")
    XCTAssertTrue(app.buttons["Unmute video"].firstMatch.waitForExistence(timeout: 5))
  }

  /// Escape closes the window, and the focus returns to the gallery.
  func testFullScreen() {
    open("VideoPlayer", style: "cofob")
    app.buttons["Play video"].firstMatch.click()
    let enter = app.buttons["Enter full screen"].firstMatch
    XCTAssertTrue(enter.waitForExistence(timeout: 5))
    enter.click()
    let exit = app.buttons["Exit full screen"].firstMatch
    XCTAssertTrue(exit.waitForExistence(timeout: 10))
    press(.escape)
    XCTAssertTrue(exit.waitForNonExistence(timeout: 10))
    XCTAssertTrue(enter.waitForExistence(timeout: 10))
  }

  func testRecording() {
    open("AsciinemaPlayer", style: "cofob")
    let play = app.buttons["Play"].firstMatch
    reveal(play)
    play.click()
    XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 10))
    XCTAssertTrue(text("Recording unavailable").waitForExistence(timeout: 10))
    XCTAssertTrue(text("Player: failed").exists)
  }

  private func contains(_ text: String) -> XCUIElement {
    app.staticTexts.matching(NSPredicate(format: "value CONTAINS %@", text)).firstMatch
  }
}
