import AVFoundation
import SwiftUI

/// Playback that `CfAudioPlayer` and `CfVideoPlayer` control. `CfAVPlayer` is the one for files and streams.
@MainActor public protocol CfMediaPlayer: AnyObject, Observable {
  var isPlaying: Bool { get }
  var position: Duration { get }
  /// `nil` while it is not known, and for a live stream.
  var duration: Duration? { get }
  /// From 0 to 1.
  var volume: Double { get set }
  /// The subtitle at this moment.
  var subtitle: String { get }
  /// After an error. `play()` tries again.
  var hasFailed: Bool { get }

  func play()
  func pause()
  func seek(to position: Duration)

  /// Loads the duration. The players call it when they appear.
  func prepare()
  /// The picture of a video. The system style shows it in the player of the OS.
  var videoPlayer: AVPlayer? { get }
}

extension CfMediaPlayer {
  public var subtitle: String { "" }
  public var hasFailed: Bool { false }
  public var videoPlayer: AVPlayer? { nil }
  public func prepare() {}
}

/// Plays a file or a stream with `AVPlayer`:
///
/// ```swift
/// @State private var player = CfAVPlayer(url: recording)
///
/// CfAudioPlayer(player)
/// ```
///
/// AVFoundation does not play WebM.
@MainActor @Observable public final class CfAVPlayer: CfMediaPlayer {
  public private(set) var isPlaying = false
  public private(set) var position = Duration.zero
  public private(set) var duration: Duration?
  public private(set) var hasFailed = false
  public var volume: Double {
    didSet { player?.volume = Float(volume) }
  }
  /// The player after `prepare()`.
  public private(set) var videoPlayer: AVPlayer?
  public var subtitle: String { cues.first { $0.time.contains(position) }?.text ?? "" }

  @ObservationIgnored private let url: URL
  @ObservationIgnored private let isLooping: Bool
  @ObservationIgnored private let cues: [CfSubtitleCue]
  @ObservationIgnored private var observers: [NSKeyValueObservation] = []
  @ObservationIgnored private var timer: Any?
  @ObservationIgnored private var end: Task<Void, Never>?
  @ObservationIgnored private var hasEnded = false
  private var player: AVPlayer? { videoPlayer }

  /// - Parameters:
  ///   - volume: From 0 to 1. A muted video starts with 0.
  ///   - subtitles: The text of a WebVTT file. Subtitles in the file of the video need nothing.
  public init(url: URL, volume: Double = 1, isLooping: Bool = false, subtitles: String = "") {
    self.url = url
    self.volume = volume
    self.isLooping = isLooping
    cues = CfSubtitleCue.parse(subtitles)
  }

  isolated deinit { unload() }

  public func prepare() {
    if player == nil { load() }
  }

  public func play() {
    if hasFailed || player == nil { load() }
    if hasEnded { seek(to: .zero) }
    player?.play()
  }

  public func pause() { player?.pause() }

  public func seek(to position: Duration) {
    hasEnded = false
    self.position = position
    player?.seek(to: position.time, toleranceBefore: .zero, toleranceAfter: .zero)
  }

  private func unload() {
    end?.cancel()
    observers = []
    if let timer { player?.removeTimeObserver(timer) }
    timer = nil
    player?.pause()
  }

  private func load() {
    unload()
    hasFailed = false
    hasEnded = false
    let item = AVPlayerItem(url: url)
    let player = AVPlayer(playerItem: item)
    player.volume = Float(volume)
    player.actionAtItemEnd = isLooping ? .none : .pause
    // The callbacks come on other threads.
    observers = [
      player.observe(\.timeControlStatus) { [weak self] _, _ in
        Task { @MainActor in self?.update() }
      },
      item.observe(\.status) { [weak self] _, _ in
        Task { @MainActor in self?.update() }
      },
    ]
    timer = player.addPeriodicTimeObserver(forInterval: CMTime(value: 1, timescale: 10), queue: .main) {
      [weak self] time in
      MainActor.assumeIsolated {
        guard let self, !self.hasEnded, time.isNumeric else { return }
        self.position = .seconds(time.seconds)
      }
    }
    end = Task { [weak self] in
      for await _ in NotificationCenter.default.notifications(
        named: AVPlayerItem.didPlayToEndTimeNotification, object: item
      ).map({ _ in () }) {
        self?.finish()
      }
    }
    videoPlayer = player
  }

  private func update() {
    guard let player, let item = player.currentItem else { return }
    isPlaying = player.timeControlStatus != .paused
    if item.status == .failed {
      hasFailed = true
      isPlaying = false
    }
    if item.status == .readyToPlay, item.duration.isNumeric { duration = .seconds(item.duration.seconds) }
  }

  private func finish() {
    if isLooping {
      seek(to: .zero)
    } else {
      hasEnded = true
      if let duration { position = duration }
    }
  }
}

/// A subtitle of a WebVTT file.
struct CfSubtitleCue: Equatable {
  let time: Range<Duration>
  let text: String

  /// Reads the times and the text. Settings of the position and tags are not used.
  static func parse(_ text: String) -> [CfSubtitleCue] {
    var cues: [CfSubtitleCue] = []
    var time: Range<Duration>?
    var lines: [String] = []
    func finish() {
      if let range = time, !lines.isEmpty {
        cues.append(CfSubtitleCue(time: range, text: lines.joined(separator: "\n")))
      }
      time = nil
      lines = []
    }
    for line in text.components(separatedBy: .newlines) {
      if line.contains("-->") {
        finish()
        let parts = line.components(separatedBy: "-->")
        if let start = seconds(parts[0]), let end = seconds(parts[1]), start < end {
          time = .seconds(start)..<Duration.seconds(end)
        }
      } else if line.allSatisfy(\.isWhitespace) {
        finish()
      } else if time != nil {
        lines.append(line.replacing(/<[^>]*>/, with: ""))
      }
    }
    finish()
    return cues
  }

  /// The seconds of `01:02:03.450`. The hours are optional, and settings can follow.
  private static func seconds(_ text: String) -> Double? {
    guard let time = text.split(whereSeparator: \.isWhitespace).first else { return nil }
    let parts = time.split(separator: ":").map { Double($0) }
    guard (2...3).contains(parts.count) else { return nil }
    return parts.reduce(0) { sum, part in part.flatMap { part in sum.map { $0 * 60 + part } } }
  }
}

extension Duration {
  var seconds: Double { self / .seconds(1) }
  var time: CMTime { CMTime(seconds: seconds, preferredTimescale: 600) }
}
