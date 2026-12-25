import SwiftUI

/// The state and the control of a `CfAsciinemaPlayer`. The functions do nothing before the player is ready.
@MainActor @Observable public final class CfAsciinemaPlayerState {
  public enum Status: Sendable { case loading, ready, failed }

  public internal(set) var status = Status.loading
  public internal(set) var isPlaying = false
  /// The height that the page needs.
  var height = 0.0
  @ObservationIgnored let load: () async throws -> String
  @ObservationIgnored weak var page: CfAsciinemaPage?

  /// - Parameter recording: The text of an asciicast file.
  public init(recording: String) { load = { recording } }

  /// - Parameter load: Returns the text of an asciicast file. After an error the player shows its text for errors.
  public init(load: @escaping () async throws -> String) { self.load = load }

  public func play() { page?.send("play") }
  public func pause() { page?.send("pause") }
  public func seek(to position: Duration) { page?.send("seek", position / .seconds(1)) }
  public func seekToEnd() { page?.send("seek", "100%") }

  func fail() {
    status = .failed
    isPlaying = false
  }
}

public struct CfAsciinemaMarker: Hashable, Sendable {
  public let time: Duration
  public let label: String

  public init(_ time: Duration, label: String = "") {
    self.time = time
    self.label = label
  }
}

/// How a recording plays.
public struct CfAsciinemaOptions: Hashable, Sendable {
  public enum Loop: Hashable, Sendable {
    case times(Int)
    case forever
  }

  public var autoPlay: Bool
  public var loop: Loop
  public var startAt: Duration
  public var speed: Double
  public var idleTimeLimit: Duration?
  public var poster: String?
  public var controls: Bool
  public var markers: [CfAsciinemaMarker]
  public var pausesOnMarkers: Bool

  /// - Parameters:
  ///   - idleTimeLimit: The longest pause without output.
  ///   - poster: The picture before the start, for example `npt:2` for the state after 2 seconds.
  ///   - pausesOnMarkers: Stops at each of the markers.
  public init(
    autoPlay: Bool = false, loop: Loop = .times(1), startAt: Duration = .zero, speed: Double = 1,
    idleTimeLimit: Duration? = nil, poster: String? = nil, controls: Bool = true,
    markers: [CfAsciinemaMarker] = [], pausesOnMarkers: Bool = false
  ) {
    self.autoPlay = autoPlay
    self.loop = loop
    self.startAt = startAt
    self.speed = speed
    self.idleTimeLimit = idleTimeLimit
    self.poster = poster
    self.controls = controls
    self.markers = markers
    self.pausesOnMarkers = pausesOnMarkers
  }

  /// The options of the web player.
  var values: [String: Any] {
    var values: [String: Any] = [
      "autoPlay": autoPlay, "startAt": startAt / .seconds(1), "speed": speed,
      "controls": controls ? "auto" : false, "pauseOnMarkers": pausesOnMarkers,
      "markers": markers.map { [$0.time / .seconds(1), $0.label] as [Any] },
    ]
    switch loop {
    case .times(let count): values["loop"] = count
    case .forever: values["loop"] = true
    }
    if let idleTimeLimit { values["idleTimeLimit"] = idleTimeLimit / .seconds(1) }
    if let poster { values["poster"] = poster }
    return values
  }
}
