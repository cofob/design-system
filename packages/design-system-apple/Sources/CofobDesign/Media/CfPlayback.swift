import SwiftUI

/// What both players know about a `CfMediaPlayer`.
@MainActor @Observable final class CfPlayback {
  let player: any CfMediaPlayer
  var durationHint: Duration?
  /// The volume before the player was muted.
  private var lastVolume = 1.0

  init(player: any CfMediaPlayer, durationHint: Duration?) {
    self.player = player
    self.durationHint = durationHint
  }

  var duration: Duration { player.duration ?? durationHint ?? .zero }
  /// A live stream has no duration, but it still reports the time.
  var position: Duration {
    duration > .zero ? min(max(.zero, player.position), duration) : player.position
  }
  var progress: Double { duration > .zero ? position / duration : 0 }
  var isMuted: Bool { player.volume == 0 }

  func toggle() {
    if player.isPlaying { player.pause() } else { player.play() }
  }

  func seek(progress: Double) {
    if duration > .zero { player.seek(to: duration * min(1, max(0, progress))) }
  }

  func seek(by time: Duration) {
    let next = max(.zero, player.position + time)
    player.seek(to: duration > .zero ? min(duration, next) : next)
  }

  func setVolume(_ volume: Double) {
    let next = min(1, max(0, volume))
    if next > 0 { lastVolume = next }
    player.volume = next
  }

  func changeVolume(by step: Double) { setVolume((isMuted ? lastVolume : player.volume) + step) }

  func toggleMute() {
    if isMuted {
      player.volume = lastVolume
    } else {
      lastVolume = player.volume
      player.volume = 0
    }
  }

  var times: String { "\(Self.text(position)) / \(Self.text(duration))" }

  /// Such as 1:05 or 1:00:05.
  static func text(_ time: Duration) -> String {
    let time = Duration.seconds(time.components.seconds)
    return time < .seconds(3600)
      ? time.formatted(.time(pattern: .minuteSecond)) : time.formatted(.time(pattern: .hourMinuteSecond))
  }
}

/// The timeline or the volume of a player. The slider is the stock one in both styles.
struct CfMediaSlider: View {
  let label: Text
  /// The text of the value for assistive apps.
  let text: Text
  let value: Double
  let change: (Double) -> Void

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfPalette) private var palette

  var body: some View {
    Slider(
      value: Binding {
        value
      } set: {
        if $0 != value { change($0) }
      }, in: 0...1
    ) {
      label
    }
    .labelsHidden()
    .modifier(CfMediaKeys(value: value, change: change))
    .tint(Color(theme.style == .cofob ? palette.accent : palette.accentSolid))
    .controlSize(CfPlatform.controlSize(.sm, density: theme.density))
    .accessibilityValue(text)
    .accessibilityAdjustableAction { change(value + ($0 == .increment ? 0.05 : -0.05)) }
    .cfTarget()
  }
}

/// The keys of a slider. The time goes from left to right in every language.
struct CfMediaKeys: ViewModifier {
  let value: Double
  let change: (Double) -> Void

  func body(content: Content) -> some View {
    content.onKeyPress(
      keys: [.leftArrow, .rightArrow, .upArrow, .downArrow, .home, .end], phases: [.down, .repeat]
    ) { press in
      guard press.modifiers.isDisjoint(with: [.command, .control, .option]) else { return .ignored }
      switch press.key {
      case .home: change(0)
      case .end: change(1)
      case .rightArrow, .upArrow: change(min(1, value + 0.05))
      default: change(max(0, value - 0.05))
      }
      return .handled
    }
  }
}

extension CfPlayback {
  func timeline(_ label: Text) -> CfMediaSlider {
    CfMediaSlider(label: label, text: timeText, value: progress) { self.seek(progress: $0) }
  }

  func volume(_ label: Text) -> CfMediaSlider {
    CfMediaSlider(
      label: label, text: Text(player.volume, format: .percent.precision(.fractionLength(0))),
      value: player.volume
    ) { self.setVolume($0) }
  }

  var timeText: Text {
    Text("\(Self.text(position)) of \(Self.text(duration))", bundle: .module)
  }
}

/// A player that the app has, or one for a file.
enum CfPlayerSource {
  case player(any CfMediaPlayer)
  case url(URL)

  @MainActor var player: any CfMediaPlayer {
    switch self {
    case .player(let player): player
    case .url(let url): CfAVPlayer(url: url)
    }
  }

  var id: AnyHashable {
    switch self {
    case .player(let player): ObjectIdentifier(player)
    case .url(let url): url
    }
  }
}

/// Keeps the playback as long as the view shows the same player.
struct CfPlaybackHost<Content: View>: View {
  let source: CfPlayerSource
  let durationHint: Duration?
  @ViewBuilder let content: (CfPlayback) -> Content

  var body: some View {
    CfPlaybackState(source: source, durationHint: durationHint, content: content).id(source.id)
  }
}

private struct CfPlaybackState<Content: View>: View {
  let durationHint: Duration?
  let content: (CfPlayback) -> Content

  @State private var playback: CfPlayback
  /// An image of a test must not depend on the time that a file needs.
  @Environment(\.cfRepeats) private var loads

  init(source: CfPlayerSource, durationHint: Duration?, content: @escaping (CfPlayback) -> Content) {
    self.durationHint = durationHint
    self.content = content
    // A player loads its file later, so a new one for each update costs nothing.
    _playback = State(initialValue: CfPlayback(player: source.player, durationHint: durationHint))
  }

  var body: some View {
    content(playback)
      .onAppear { if loads { playback.player.prepare() } }
      .onChange(of: durationHint) { playback.durationHint = durationHint }
      // The time goes from left to right in every language.
      .environment(\.layoutDirection, .leftToRight)
  }
}

/// The symbols of the buttons.
extension CfPlayback {
  var playSymbol: String { player.isPlaying ? "pause.fill" : "play.fill" }
  var volumeSymbol: String { isMuted ? "speaker.slash.fill" : "speaker.wave.2.fill" }
}
