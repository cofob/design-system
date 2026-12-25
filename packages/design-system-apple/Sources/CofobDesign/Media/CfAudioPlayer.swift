import SwiftUI

/// The texts of a `CfAudioPlayer`. The default texts follow the language of the app.
public struct CfAudioPlayerLabels {
  let play, pause, timeline, mute, unmute, volume: Text
  let error: LocalizedStringResource

  public init(
    play: LocalizedStringResource? = nil, pause: LocalizedStringResource? = nil,
    timeline: LocalizedStringResource? = nil, mute: LocalizedStringResource? = nil,
    unmute: LocalizedStringResource? = nil, volume: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil
  ) {
    let own = { (key: String.LocalizationValue) in
      LocalizedStringResource(key, bundle: .atURL(Bundle.module.bundleURL))
    }
    self.play = Text(play ?? own("Play audio"))
    self.pause = Text(pause ?? own("Pause audio"))
    self.timeline = Text(timeline ?? own("Playback position"))
    self.mute = Text(mute ?? own("Mute audio"))
    self.unmute = Text(unmute ?? own("Unmute audio"))
    self.volume = Text(volume ?? own("Volume"))
    self.error = error ?? own("Audio cannot be played")
  }
}

/// Plays audio:
///
/// ```swift
/// CfAudioPlayer(url: recording)
/// CfAudioPlayer(url: message, waveform: levels)
/// ```
///
/// With a `CfAVPlayer` of its own, an app can read the state and control the playback.
public struct CfAudioPlayer: View {
  let source: CfPlayerSource
  let durationHint: Duration?
  let waveform: [Double]
  let labels: CfAudioPlayerLabels

  /// - Parameters:
  ///   - durationHint: The duration until the player knows it.
  ///   - waveform: The levels of a voice message from 0 to 1. They are the timeline, and there is no volume.
  public init(
    _ player: any CfMediaPlayer, durationHint: Duration? = nil, waveform: [Double] = [],
    labels: CfAudioPlayerLabels = CfAudioPlayerLabels()
  ) {
    source = .player(player)
    self.durationHint = durationHint
    self.waveform = waveform
    self.labels = labels
  }

  /// - Parameters:
  ///   - durationHint: The duration until the player knows it.
  ///   - waveform: The levels of a voice message from 0 to 1. They are the timeline, and there is no volume.
  public init(
    url: URL, durationHint: Duration? = nil, waveform: [Double] = [],
    labels: CfAudioPlayerLabels = CfAudioPlayerLabels()
  ) {
    source = .url(url)
    self.durationHint = durationHint
    self.waveform = waveform
    self.labels = labels
  }

  public var body: some View {
    CfPlaybackHost(source: source, durationHint: durationHint) { playback in
      if waveform.isEmpty {
        CfAudioControls(playback: playback, labels: labels)
      } else {
        CfVoiceMessage(playback: playback, levels: waveform, labels: labels)
      }
    }
  }
}

private struct CfAudioControls: View {
  let playback: CfPlayback
  let labels: CfAudioPlayerLabels

  @Environment(\.dynamicTypeSize) private var textSize
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusLg)
    VStack(alignment: .leading, spacing: metrics.space2) {
      HStack(spacing: metrics.space2) {
        button(playback.player.isPlaying ? labels.pause : labels.play, playback.playSymbol, playback.toggle)
        playback.timeline(labels.timeline)
      }
      HStack(spacing: metrics.space2) {
        button(playback.isMuted ? labels.unmute : labels.mute, playback.volumeSymbol, playback.toggleMute)
        playback.volume(labels.volume)
        if !textSize.isAccessibilitySize { CfMediaTime(text: playback.times) }
      }
      // Large text needs the width of the volume.
      if textSize.isAccessibilitySize { CfMediaTime(text: playback.times) }
      if playback.player.hasFailed { CfMediaError(text: labels.error) }
    }
    .padding(metrics.space2)
    .background(.cf(\.surfaceMuted), in: shape)
    .overlay { shape.strokeBorder(.cf(\.border)) }
    .accessibilityElement(children: .contain)
  }

  private func button(_ label: Text, _ symbol: String, _ action: @escaping () -> Void) -> some View {
    Button(action: action) {
      Label {
        label
      } icon: {
        Image(systemName: symbol)
      }
    }
    .buttonStyle(.cfIcon(.ghost, size: .sm))
  }
}

private struct CfVoiceMessage: View {
  let playback: CfPlayback
  let levels: [Double]
  let labels: CfAudioPlayerLabels

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    let player = playback.player
    VStack(alignment: .leading, spacing: metrics.space1) {
      HStack(spacing: metrics.space2) {
        Button(action: playback.toggle) {
          Label {
            player.isPlaying ? labels.pause : labels.play
          } icon: {
            Image(systemName: playback.playSymbol)
          }
        }
        .buttonStyle(CfRoundButtonStyle())
        .focusEffectDisabled()
        CfWaveform(playback: playback, levels: levels, label: labels.timeline)
        // A short recording shows its duration until it plays.
        CfMediaTime(
          text: CfPlayback.text(
            !player.isPlaying && player.position == .zero ? playback.duration : player.position))
      }
      if player.hasFailed { CfMediaError(text: labels.error) }
    }
    .frame(minWidth: 224)
    .accessibilityElement(children: .contain)
  }
}

private struct CfRoundButtonStyle: ButtonStyle {
  @Environment(\.cfMetrics) private var metrics

  func makeBody(configuration: Configuration) -> some View {
    let size = metrics.controlHeightSm
    CfButtonFace(
      colors: CfButtonVariant.primary.colors(tone: nil), height: size, width: size, radius: size / 2,
      isPressed: configuration.isPressed,
      label: configuration.label.labelStyle(.iconOnly)
        .font(.system(size: metrics.icon4 * 0.8, weight: .medium)))
  }
}

/// The levels of a voice message as a timeline.
private struct CfWaveform: View {
  let playback: CfPlayback
  let levels: [Double]
  let label: Text

  @FocusState private var isFocused: Bool
  @State private var width = 1.0
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled

  var body: some View {
    let progress = playback.progress
    Canvas { context, size in
      let step = size.width / Double(levels.count)
      var bars = Path()
      for (index, level) in levels.enumerated() {
        let x = (Double(index) + 0.5) * step
        let half = max(0.05, min(1, max(0, level)) * (size.height - 2) / 2)
        bars.move(to: CGPoint(x: x, y: size.height / 2 - half))
        bars.addLine(to: CGPoint(x: x, y: size.height / 2 + half))
      }
      let line = StrokeStyle(lineWidth: 2, lineCap: .round)
      context.stroke(bars, with: .style(.cf(\.borderStrong)), style: line)
      context.clip(to: Path(CGRect(x: 0, y: 0, width: size.width * progress, height: size.height)))
      context.stroke(bars, with: .style(.cf(\.accent)), style: line)
    }
    .frame(height: 28 * metrics.densityScale)
    .frame(minHeight: metrics.targetSize)
    .contentShape(.rect)
    .onGeometryChange(for: Double.self) {
      $0.size.width
    } action: {
      width = $0
    }
    .focusable(isEnabled)
    .focused($isFocused)
    .focusEffectDisabled()
    .cfFocusRing(isFocused, cornerRadius: metrics.radiusSm)
    .modifier(CfMediaKeys(value: progress) { playback.seek(progress: $0) })
    .cfScrub { point in
      if isEnabled, let point { playback.seek(progress: point.x / max(1, width)) }
    }
    .opacity(isEnabled ? 1 : 0.5)
    .accessibilityRepresentation { playback.timeline(label) }
  }
}

/// The time of a player. The timeline says it to assistive apps.
struct CfMediaTime: View {
  let text: String

  var body: some View {
    Text(verbatim: text).cfMonoFont(\.fontXs).monospacedDigit().foregroundStyle(.cf(\.textMuted))
      .lineLimit(1).fixedSize().accessibilityHidden(true)
  }
}

struct CfMediaError: View {
  let text: LocalizedStringResource

  var body: some View {
    Text(text).cfFont(\.fontSm).foregroundStyle(.cf(\.danger))
      .frame(maxWidth: .infinity, alignment: .leading)
      .onAppear { AccessibilityNotification.Announcement(String(localized: text)).post() }
  }
}
