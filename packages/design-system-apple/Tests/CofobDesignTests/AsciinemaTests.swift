import Foundation
import Testing
import WebKit

@testable import CofobAsciinema
@testable import CofobDesign

@MainActor @Suite(.serialized) struct AsciinemaTests {
  private static let recording = """
    {"version":2,"width":60,"height":4}
    [0.1,"o","$ npm test\\r\\n"]
    [60,"o","214 tests passed\\r\\n"]
    """

  @Test func givesOnlyItsOwnFiles() throws {
    let files = CfAsciinemaFiles(recording: "text")
    #expect(files.file(CfAsciinemaFiles.page)?.type == "text/html")
    #expect(
      files.file(try #require(URL(string: "cofob-asciinema://player/recording")))?.data == Data("text".utf8))
    for address in [
      "cofob-asciinema://player/other.js", "cofob-asciinema://player/../Info.plist",
      "cofob-asciinema://other/player.js", "https://player/player.js",
    ] {
      #expect(files.file(try #require(URL(string: address))) == nil, "\(address)")
    }
  }

  @Test func givesTheOptionsOfTheWebPlayer() {
    let options = CfAsciinemaOptions(
      loop: .forever, startAt: .seconds(2), idleTimeLimit: .milliseconds(500), controls: false,
      markers: [CfAsciinemaMarker(.seconds(1), label: "One")])
    #expect(options.values["loop"] as? Bool == true)
    #expect(options.values["startAt"] as? Double == 2)
    #expect(options.values["idleTimeLimit"] as? Double == 0.5)
    #expect(options.values["controls"] as? Bool == false)
    #expect(options.values["poster"] == nil)
  }

  @Test func playsInThePage() async throws {
    let state = CfAsciinemaPlayerState(recording: Self.recording)
    let page = CfAsciinemaPage(
      state: state, recording: Self.recording, label: "Tests", options: CfAsciinemaOptions(),
      style: CfAsciinemaStyle(isDark: false, density: .compact))
    page.frame = CGRect(x: 0, y: 0, width: 480, height: 1)
    try await wait { state.status != .loading && state.height > 0 }
    #expect(state.status == .ready)
    state.play()
    try await wait { state.isPlaying }
    state.pause()
    try await wait { !state.isPlaying }
    page.setStyle(CfAsciinemaStyle(isDark: true, density: .dense))
    try await wait {
      try await page.evaluateJavaScript("document.documentElement.dataset.theme") as? String == "dark"
    }
    // The page cannot load other addresses.
    let address = try await page.callAsyncJavaScript(
      "try { await fetch('https://example.invalid/'); return 'open' } catch { return 'closed' }",
      contentWorld: .page)
    #expect(address as? String == "closed")
  }

  private func wait(_ condition: () async throws -> Bool) async throws {
    for _ in 0..<500 {
      if try await condition() { return }
      try await Task.sleep(for: .milliseconds(20))
    }
    Issue.record("The page did not change.")
  }
}
