import CofobDesign
import SwiftUI

/// The texts of a `CfAsciinemaPlayer`. The default texts follow the language of the app.
public struct CfAsciinemaPlayerLabels {
  let loading, error, fallback: LocalizedStringResource

  public init(
    loading: LocalizedStringResource? = nil, error: LocalizedStringResource? = nil,
    fallback: LocalizedStringResource? = nil
  ) {
    let own = { (key: String.LocalizationValue) in
      LocalizedStringResource(key, bundle: .atURL(Bundle.module.bundleURL))
    }
    self.loading = loading ?? own("Loading the terminal recording")
    self.error = error ?? own("The terminal recording cannot be played")
    self.fallback = fallback ?? own("Open the recording")
  }
}

/// Plays a recording of a terminal:
///
/// ```swift
/// CfAsciinemaPlayer(recording: checks, label: "Checks", options: CfAsciinemaOptions(poster: "npt:2"))
/// ```
///
/// It shows the web player in a web view with the files of this module. The web view has no access to the network, and it
/// opens no links.
public struct CfAsciinemaPlayer: View {
  private let state: CfAsciinemaPlayerState?
  private let recording: String
  private let label: LocalizedStringResource
  private let options: CfAsciinemaOptions
  private let labels: CfAsciinemaPlayerLabels
  private let onFallback: (() -> Void)?

  /// - Parameters:
  ///   - recording: The text of an asciicast file.
  ///   - label: The name for assistive apps.
  public init(
    recording: String, label: LocalizedStringResource, options: CfAsciinemaOptions = CfAsciinemaOptions(),
    labels: CfAsciinemaPlayerLabels = CfAsciinemaPlayerLabels()
  ) {
    state = nil
    self.recording = recording
    self.label = label
    self.options = options
    self.labels = labels
    onFallback = nil
  }

  /// - Parameters:
  ///   - label: The name for assistive apps.
  ///   - onFallback: Opens the recording in another way. It adds a button while the player loads and after an error.
  public init(
    _ state: CfAsciinemaPlayerState, label: LocalizedStringResource,
    options: CfAsciinemaOptions = CfAsciinemaOptions(),
    labels: CfAsciinemaPlayerLabels = CfAsciinemaPlayerLabels(), onFallback: (() -> Void)? = nil
  ) {
    self.state = state
    recording = ""
    self.label = label
    self.options = options
    self.labels = labels
    self.onFallback = onFallback
  }

  public var body: some View {
    if let state {
      CfAsciinemaContent(state: state, label: label, options: options, labels: labels, onFallback: onFallback)
        .id(ObjectIdentifier(state))
    } else {
      CfAsciinemaOwner(recording: recording) {
        CfAsciinemaContent(state: $0, label: label, options: options, labels: labels, onFallback: onFallback)
      }
      .id(recording)
    }
  }
}

private struct CfAsciinemaOwner<Content: View>: View {
  let content: (CfAsciinemaPlayerState) -> Content

  @State private var state: CfAsciinemaPlayerState

  init(recording: String, content: @escaping (CfAsciinemaPlayerState) -> Content) {
    self.content = content
    _state = State(initialValue: CfAsciinemaPlayerState(recording: recording))
  }

  var body: some View { content(state) }
}

private struct CfAsciinemaContent: View {
  let state: CfAsciinemaPlayerState
  let label: LocalizedStringResource
  let options: CfAsciinemaOptions
  let labels: CfAsciinemaPlayerLabels
  let onFallback: (() -> Void)?

  @State private var recording: String?
  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.colorScheme) private var scheme
  /// The images of the tests show the player before it loads.
  @Environment(\.cfRepeats) private var loads

  var body: some View {
    let isReady = state.status == .ready
    let shape = RoundedRectangle(cornerRadius: metrics.radiusLg)
    ZStack(alignment: .top) {
      if let recording, state.status != .failed {
        CfAsciinemaView(
          state: state, recording: recording, label: String(localized: label), options: options,
          style: CfAsciinemaStyle(isDark: scheme == .dark, density: theme.density)
        )
        .id(options)
        .frame(height: max(1, state.height))
        .background(.cf(\.canvas))
        .clipShape(shape)
        .overlay { shape.strokeBorder(.cf(\.border)) }
        // The page measures itself before it is visible.
        .opacity(isReady ? 1 : 0)
        .accessibilityHidden(!isReady)
      }
      if !isReady {
        let hasFailed = state.status == .failed
        CfAlert(
          hasFailed ? labels.error : labels.loading, tone: hasFailed ? .warning : .info, announces: hasFailed
        ) {
          if let onFallback {
            Button(action: onFallback) { Text(labels.fallback) }.buttonStyle(.cfLink())
          }
        }
      }
    }
    .frame(maxWidth: .infinity)
    .task {
      guard loads, recording == nil else { return }
      do {
        recording = try await state.load()
      } catch is CancellationError {
      } catch {
        state.fail()
      }
    }
  }
}

#if os(macOS)
  private struct CfAsciinemaView: NSViewRepresentable {
    let state: CfAsciinemaPlayerState
    let recording: String
    let label: String
    let options: CfAsciinemaOptions
    let style: CfAsciinemaStyle

    func makeNSView(context: Context) -> CfAsciinemaPage {
      CfAsciinemaPage(state: state, recording: recording, label: label, options: options, style: style)
    }

    func updateNSView(_ page: CfAsciinemaPage, context: Context) { page.setStyle(style) }
  }
#else
  private struct CfAsciinemaView: UIViewRepresentable {
    let state: CfAsciinemaPlayerState
    let recording: String
    let label: String
    let options: CfAsciinemaOptions
    let style: CfAsciinemaStyle

    func makeUIView(context: Context) -> CfAsciinemaPage {
      CfAsciinemaPage(state: state, recording: recording, label: label, options: options, style: style)
    }

    func updateUIView(_ page: CfAsciinemaPage, context: Context) { page.setStyle(style) }
  }
#endif
