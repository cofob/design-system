import Foundation
import Testing

@testable import CofobDesign
@testable import GalleryPages

@MainActor @Observable private final class SilentPlayer: CfMediaPlayer {
  var isPlaying = false
  var position = Duration.zero
  var duration: Duration?
  var volume = 0.4

  func play() { isPlaying = true }
  func pause() { isPlaying = false }
  func seek(to position: Duration) { self.position = position }
}

@MainActor struct PlaybackTests {
  private let player = SilentPlayer()

  @Test func usesTheHintUntilTheDurationIsKnown() {
    let playback = CfPlayback(player: player, durationHint: .seconds(65))
    #expect(playback.times == "0:00 / 1:05")
    player.duration = .seconds(3605)
    #expect(playback.times == "0:00 / 1:00:05")
  }

  @Test func staysInsideOfTheRecording() {
    player.duration = .seconds(8)
    let playback = CfPlayback(player: player, durationHint: nil)
    playback.seek(by: .seconds(5))
    playback.seek(by: .seconds(5))
    #expect(player.position == .seconds(8))
    playback.seek(by: .seconds(-20))
    #expect(player.position == .zero)
    playback.seek(progress: 0.5)
    #expect(player.position == .seconds(4))
  }

  /// A live stream has a time but no end.
  @Test func showsTheTimeOfALiveStream() {
    let playback = CfPlayback(player: player, durationHint: nil)
    playback.seek(by: .seconds(5))
    #expect(playback.position == .seconds(5))
    #expect(playback.progress == 0)
  }

  @Test func restoresTheVolume() {
    let playback = CfPlayback(player: player, durationHint: nil)
    playback.toggleMute()
    #expect(player.volume == 0)
    playback.toggleMute()
    #expect(player.volume == 0.4)
    playback.setVolume(0)
    playback.changeVolume(by: 0.1)
    #expect(player.volume == 0.5)
  }
}

struct SubtitleTests {
  @Test func readsWebVTT() {
    let cues = CfSubtitleCue.parse(
      """
      WEBVTT

      1
      00:00.500 --> 00:02.000 line:0
      <v Chris>Hello
      world

      01:00:00.000 --> 01:00:01.000
      Late

      bad --> 00:01.000
      Not a cue
      """)
    #expect(
      cues == [
        CfSubtitleCue(time: .milliseconds(500)..<Duration.seconds(2), text: "Hello\nworld"),
        CfSubtitleCue(time: .seconds(3600)..<Duration.seconds(3601), text: "Late"),
      ])
  }
}

/// The video of the gallery has no sound.
@MainActor @Suite(.serialized) struct AVPlayerTests {
  @Test func playsToTheEnd() async throws {
    let player = CfAVPlayer(url: SampleMedia.video, subtitles: "00:00.000 --> 00:09.000\nHello!")
    player.play()
    try await wait { player.isPlaying && player.position > .zero }
    #expect(player.subtitle == "Hello!")
    #expect(player.duration == .seconds(2))
    player.seek(to: .milliseconds(1800))
    try await wait { !player.isPlaying && player.position == .seconds(2) }
    player.play()
    try await wait { player.isPlaying && player.position < .seconds(1) }
    player.pause()
    try await wait { !player.isPlaying }
  }

  @Test func reportsAMissingFile() async throws {
    let player = CfAVPlayer(url: URL(filePath: "/missing.mp4"))
    player.prepare()
    try await wait { player.hasFailed }
  }

  private func wait(_ condition: () -> Bool) async throws {
    for _ in 0..<500 where !condition() { try await Task.sleep(for: .milliseconds(20)) }
    try #require(condition())
  }
}
