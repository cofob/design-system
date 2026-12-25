import XCTest

final class MediaPageTests: PageTestCase {
  func testRichTextEditor() throws { try check("RichTextEditor") }
  func testAudioPlayer() throws { try check("AudioPlayer") }
  func testVideoPlayer() throws { try check("VideoPlayer") }
  func testAsciinemaPlayer() throws { try check("AsciinemaPlayer") }
}

/// The sample video has no sound, and the audio is muted before it plays.
final class MediaTests: GalleryTestCase {
  func testEditor() {
    show("RichTextEditor")
    let editor = app.textViews["Note"].firstMatch
    editor.tap()
    app.buttons["Bold"].firstMatch.tap()
    app.typeText("Text")
    XCTAssertEqual(editor.value as? String, "Text")
    XCTAssertTrue(app.buttons["Bold"].firstMatch.isSelected)
    app.buttons["Undo"].firstMatch.tap()
    expect(editor, value: "")
  }

  func testAudio() {
    show("AudioPlayer")
    app.buttons["Mute audio"].firstMatch.tap()
    expect(app.sliders["Volume"].firstMatch, value: "0%")
    app.buttons["Play audio"].firstMatch.tap()
    XCTAssertTrue(app.buttons["Pause audio"].firstMatch.waitForExistence(timeout: 5))
    expect(app.sliders["Playback position"].firstMatch, value: "0:02 of 0:02")
  }

  func testVideo() {
    show("VideoPlayer")
    app.buttons["Play video"].firstMatch.tap()
    let position = app.sliders["Playback position"].firstMatch
    XCTAssertTrue(position.waitForExistence(timeout: 5))
    expect(position, value: "0:02 of 0:02")
  }

  func testFullScreen() {
    show("VideoPlayer")
    app.buttons["Play video"].firstMatch.tap()
    app.buttons["Enter full screen"].firstMatch.tap()
    let exit = app.buttons["Exit full screen"].firstMatch
    XCTAssertTrue(exit.waitForExistence(timeout: 5))
    // The controls go away while the video plays.
    XCTAssertTrue(app.buttons["Play video"].firstMatch.waitForExistence(timeout: 5))
    exit.tap()
    XCTAssertTrue(exit.waitForNonExistence(timeout: 5))
  }

  func testRecording() {
    show("AsciinemaPlayer")
    XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 10))
    XCTAssertTrue(app.staticTexts["Recording unavailable"].waitForExistence(timeout: 10))
  }
}
