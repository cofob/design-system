import AVKit
import SwiftUI

/// The texts of a `CfVideoPlayer`. The default texts follow the language of the app.
public struct CfVideoPlayerLabels {
  let play, pause, timeline, mute, unmute, volume, fullscreen, exitFullscreen: Text
  let error: LocalizedStringResource

  public init(
    play: LocalizedStringResource? = nil, pause: LocalizedStringResource? = nil,
    timeline: LocalizedStringResource? = nil, mute: LocalizedStringResource? = nil,
    unmute: LocalizedStringResource? = nil, volume: LocalizedStringResource? = nil,
    fullscreen: LocalizedStringResource? = nil, exitFullscreen: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil
  ) {
    let own = { (key: String.LocalizationValue) in
      LocalizedStringResource(key, bundle: .atURL(Bundle.module.bundleURL))
    }
    self.play = Text(play ?? own("Play video"))
    self.pause = Text(pause ?? own("Pause video"))
    self.timeline = Text(timeline ?? own("Playback position"))
    self.mute = Text(mute ?? own("Mute video"))
    self.unmute = Text(unmute ?? own("Unmute video"))
    self.volume = Text(volume ?? own("Volume"))
    self.fullscreen = Text(fullscreen ?? own("Enter full screen"))
    self.exitFullscreen = Text(exitFullscreen ?? own("Exit full screen"))
    self.error = error ?? own("Video cannot be played")
  }
}

/// Plays a video:
///
/// ```swift
/// CfVideoPlayer(url: tour, label: "Tour of the app", caption: "The new sidebar.")
/// ```
///
/// Space or K plays, the arrows change the position and the volume, M mutes, and F fills the screen. The system style
/// shows a `CfAVPlayer` in the player of the OS, with the texts of the OS.
public struct CfVideoPlayer: View {
  let source: CfPlayerSource
  let label: LocalizedStringResource
  let caption: LocalizedStringResource?
  let aspectRatio: Double
  let durationHint: Duration?
  let poster: Image?
  let labels: CfVideoPlayerLabels

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - label: The name of the video for assistive apps.
  ///   - aspectRatio: The width divided by the height.
  ///   - durationHint: The duration until the player knows it.
  ///   - poster: The image before the video starts.
  public init(
    _ player: any CfMediaPlayer, label: LocalizedStringResource, caption: LocalizedStringResource? = nil,
    aspectRatio: Double = 16 / 9, durationHint: Duration? = nil, poster: Image? = nil,
    labels: CfVideoPlayerLabels = CfVideoPlayerLabels()
  ) {
    self.init(
      source: .player(player), label: label, caption: caption, aspectRatio: aspectRatio,
      durationHint: durationHint, poster: poster, labels: labels)
  }

  /// - Parameters:
  ///   - label: The name of the video for assistive apps.
  ///   - aspectRatio: The width divided by the height.
  ///   - durationHint: The duration until the player knows it.
  ///   - poster: The image before the video starts.
  public init(
    url: URL, label: LocalizedStringResource, caption: LocalizedStringResource? = nil,
    aspectRatio: Double = 16 / 9, durationHint: Duration? = nil, poster: Image? = nil,
    labels: CfVideoPlayerLabels = CfVideoPlayerLabels()
  ) {
    self.init(
      source: .url(url), label: label, caption: caption, aspectRatio: aspectRatio,
      durationHint: durationHint, poster: poster, labels: labels)
  }

  private init(
    source: CfPlayerSource, label: LocalizedStringResource, caption: LocalizedStringResource?,
    aspectRatio: Double, durationHint: Duration?, poster: Image?, labels: CfVideoPlayerLabels
  ) {
    self.source = source
    self.label = label
    self.caption = caption
    self.aspectRatio = aspectRatio
    self.durationHint = durationHint
    self.poster = poster
    self.labels = labels
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: metrics.space2) {
      Color.black
        .aspectRatio(aspectRatio, contentMode: .fit)
        .overlay {
          CfPlaybackHost(source: source, durationHint: durationHint) { playback in
            CfVideoFrame(playback: playback, label: label, poster: poster, labels: labels)
          }
        }
        .clipShape(.rect(cornerRadius: metrics.radiusLg))
        .overlay { RoundedRectangle(cornerRadius: metrics.radiusLg).strokeBorder(.cf(\.border)) }
      if let caption { Text(caption).cfText(.sm, tone: .muted) }
    }
  }
}

/// The video in its place, or the place while the video fills the screen.
private struct CfVideoFrame: View {
  let playback: CfPlayback
  let label: LocalizedStringResource
  let poster: Image?
  let labels: CfVideoPlayerLabels

  @State private var isFullscreen = false
  @State private var hasStarted = false
  @Environment(\.cofobTheme) private var theme
  @Environment(\.isEnabled) private var isEnabled

  var body: some View {
    let player = playback.player
    // Not a Group: without a child, it has no modifiers, and the full screen closes.
    ZStack {
      if theme.style == .system, isEnabled, let video = player.videoPlayer {
        VideoPlayer(player: video) {
          ZStack {
            if !hasStarted, let poster { poster.resizable().scaledToFit() }
            VStack {
              Spacer()
              CfVideoText(text: Text(verbatim: player.subtitle), isEmpty: player.subtitle.isEmpty)
            }
            .padding(.bottom, 64)
          }
          .allowsHitTesting(false)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(label))
      } else if !isFullscreen {
        surface
      }
    }
    .cfFullScreen(isPresented: $isFullscreen) { surface.background(.black) }
    .onAppear { start() }
    .onChange(of: player.isPlaying) { start() }
    .onChange(of: player.hasFailed) { start() }
  }

  private var surface: some View {
    CfVideoSurface(
      playback: playback, label: label, poster: poster, labels: labels, hasStarted: hasStarted,
      isFullscreen: $isFullscreen)
  }

  private func start() {
    let player = playback.player
    if player.isPlaying || player.hasFailed || player.position > .zero { hasStarted = true }
  }
}

/// The picture with the controls.
private struct CfVideoSurface: View {
  let playback: CfPlayback
  let label: LocalizedStringResource
  let poster: Image?
  let labels: CfVideoPlayerLabels
  let hasStarted: Bool
  @Binding var isFullscreen: Bool

  enum Part { case start, play, timeline, mute, volume, fullscreen }

  @FocusState private var focus: Part?
  /// The controls go away some time after the last use.
  @State private var showsControls = true
  @State private var uses = 0
  @State private var width = 0.0
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.accessibilityVoiceOverEnabled) private var hasVoiceOver
  @Environment(\.accessibilitySwitchControlEnabled) private var hasSwitchControl

  var body: some View {
    let player = playback.player
    let isVisible = showsControls || !player.isPlaying || focus != nil || hasVoiceOver || hasSwitchControl
    ZStack {
      if let video = player.videoPlayer { CfVideoPicture(player: video) }
      if !hasStarted, let poster { poster.resizable().scaledToFit().accessibilityHidden(true) }
      if hasStarted {
        Color.clear.contentShape(.rect).onTapGesture(perform: press)
      } else {
        Button(action: playback.toggle) { labels.play }
          .buttonStyle(CfVideoStartStyle())
          .focusEffectDisabled()
          .focused($focus, equals: .start)
      }
      if player.hasFailed {
        CfVideoText(text: Text(labels.error))
          .onAppear { AccessibilityNotification.Announcement(String(localized: labels.error)).post() }
      }
      VStack(spacing: metrics.space2) {
        Spacer(minLength: 0)
        CfVideoText(text: Text(verbatim: player.subtitle), isEmpty: player.subtitle.isEmpty)
        if hasStarted {
          controls
            .opacity(isVisible ? 1 : 0)
            .allowsHitTesting(isVisible)
            .cfAnimation(.cfFast, value: isVisible)
        }
      }
      .padding(metrics.space2)
    }
    .onGeometryChange(for: Double.self) {
      $0.size.width
    } action: {
      width = $0
    }
    .onContinuousHover { phase in
      if case .active = phase { uses += 1 } else { showsControls = false }
    }
    .onKeyPress(phases: [.down, .repeat], action: press)
    .onChange(of: hasStarted) { if focus == .start { focus = .play } }
    .task(id: Use(count: uses, isPlaying: player.isPlaying)) {
      showsControls = true
      guard player.isPlaying else { return }
      do {
        try await Task.sleep(for: .seconds(3))
        showsControls = false
      } catch {}
    }
    .onAppear { if isFullscreen { focus = .play } }
    .accessibilityElement(children: .contain)
    .accessibilityLabel(Text(label))
  }

  private struct Use: Equatable {
    let count: Int
    let isPlaying: Bool
  }

  private var controls: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusLg)
    return HStack(spacing: 4) {
      button(playback.player.isPlaying ? labels.pause : labels.play, playback.playSymbol, .play) {
        playback.toggle()
      }
      Text(verbatim: playback.times).cfMonoFont(\.fontXs, weight: .semibold).monospacedDigit().lineLimit(1)
        .fixedSize().accessibilityHidden(true)
      playback.timeline(labels.timeline).focused($focus, equals: .timeline)
      button(playback.isMuted ? labels.unmute : labels.mute, playback.volumeSymbol, .mute) {
        playback.toggleMute()
      }
      if width >= 416 {
        playback.volume(labels.volume).focused($focus, equals: .volume).frame(width: 80)
      }
      button(
        isFullscreen ? labels.exitFullscreen : labels.fullscreen,
        isFullscreen
          ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right",
        .fullscreen
      ) { isFullscreen.toggle() }
    }
    .foregroundStyle(.cf(\.text))
    .padding(.horizontal, metrics.space2)
    .padding(.vertical, metrics.space1)
    .background { shape.fill(.cf(\.surfaceRaised)).opacity(0.92) }
    .overlay { shape.strokeBorder(.cf(\.border)) }
    // Dark above every video.
    .environment(\.colorScheme, .dark)
  }

  private func button(_ label: Text, _ symbol: String, _ part: Part, _ action: @escaping () -> Void)
    -> some View
  {
    Button {
      uses += 1
      action()
    } label: {
      Label {
        label
      } icon: {
        Image(systemName: symbol)
      }
    }
    .buttonStyle(.cfIcon(.ghost, size: .sm))
    .focused($focus, equals: part)
  }

  /// A finger shows and hides the controls. The pointer shows them, so its click plays.
  private func press() {
    guard isEnabled else { return }
    if CfPlatform.hasPointer {
      playback.toggle()
    } else if showsControls {
      showsControls = false
    } else {
      uses += 1
    }
  }

  private func press(_ press: KeyPress) -> KeyPress.Result {
    guard isEnabled, press.modifiers.isDisjoint(with: [.command, .control, .option]) else { return .ignored }
    switch press.key {
    case .space, "k": playback.toggle()
    case .leftArrow: playback.seek(by: .seconds(-5))
    case .rightArrow: playback.seek(by: .seconds(5))
    case .upArrow: playback.changeVolume(by: 0.1)
    case .downArrow: playback.changeVolume(by: -0.1)
    case "m": playback.toggleMute()
    case "f": isFullscreen.toggle()
    default: return .ignored
    }
    uses += 1
    return .handled
  }
}

private struct CfVideoText: View {
  let text: Text
  var isEmpty = false

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    if !isEmpty {
      text.cfFont(\.fontMd).foregroundStyle(.white).multilineTextAlignment(.center)
        .padding(.horizontal, metrics.space2)
        .padding(.vertical, metrics.space1)
        .background(.black.opacity(0.75), in: .rect(cornerRadius: metrics.radiusSm))
        .padding(.horizontal, metrics.space4)
    }
  }
}

/// The whole picture starts the video.
private struct CfVideoStartStyle: ButtonStyle {
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.isFocused) private var isFocused
  @State private var isHovered = false

  func makeBody(configuration: Configuration) -> some View {
    let isActive = (isHovered || configuration.isPressed) && isEnabled
    Color.clear
      .overlay {
        CfPlayTriangle()
          .fill(isActive ? AnyShapeStyle(.cf(\.accent)) : AnyShapeStyle(.white))
          .frame(width: 52 * metrics.densityScale, height: 60 * metrics.densityScale)
          // Visible on a light poster.
          .shadow(color: .black.opacity(0.65), radius: 2, y: 1)
          .scaleEffect(configuration.isPressed ? 0.96 : 1)
      }
      .overlay {
        if isFocused {
          RoundedRectangle(cornerRadius: metrics.radiusLg)
            .strokeBorder(.cf(\.focus), lineWidth: metrics.focusWidth)
        }
      }
      .opacity(isEnabled ? 1 : 0.55)
      .contentShape(.rect)
      .onHover { isHovered = $0 }
      .cfAnimation(.cfFast, value: isActive)
      .accessibilityElement()
      .accessibilityLabel { _ in configuration.label }
  }
}

private struct CfPlayTriangle: Shape {
  func path(in rect: CGRect) -> Path {
    var path = Path()
    path.move(to: CGPoint(x: rect.minX + rect.width * 0.08, y: rect.minY))
    path.addLine(to: CGPoint(x: rect.maxX, y: rect.midY))
    path.addLine(to: CGPoint(x: rect.minX + rect.width * 0.08, y: rect.maxY))
    path.closeSubpath()
    return path
  }
}
