import SwiftUI

public enum CfVoiceRecorderStatus: String, Sendable, CaseIterable {
  /// The app waits for the permission or for the microphone.
  case waiting
  case recording
  /// There is no microphone or no permission.
  case unavailable
}

/// The texts of a `CfVoiceRecorder`.
public struct CfVoiceRecorderLabels: Sendable {
  let recorder: LocalizedStringResource
  let waiting: LocalizedStringResource
  let cancel: LocalizedStringResource
  let send: LocalizedStringResource
  let unavailable: LocalizedStringResource

  public init(
    recorder: LocalizedStringResource? = nil, waiting: LocalizedStringResource? = nil,
    cancel: LocalizedStringResource? = nil, send: LocalizedStringResource? = nil,
    unavailable: LocalizedStringResource? = nil
  ) {
    self.recorder = recorder ?? LocalizedStringResource("Voice message", bundle: .cfModule)
    self.waiting = waiting ?? LocalizedStringResource("Waiting for the microphone", bundle: .cfModule)
    self.cancel = cancel ?? LocalizedStringResource("Cancel", bundle: .cfModule)
    self.send = send ?? LocalizedStringResource("Send", bundle: .cfModule)
    self.unavailable =
      unavailable ?? LocalizedStringResource("The microphone is not available.", bundle: .cfModule)
  }
}

/// Shows the recording of a voice message. The app asks for the permission, records, and gives the state:
///
/// ```swift
/// CfVoiceRecorder(.recording, duration: recorder.duration, levels: recorder.levels) {
///   send(recorder.stop())
/// } onCancel: {
///   recorder.cancel()
/// }
/// ```
///
/// Escape cancels the recording.
public struct CfVoiceRecorder: View {
  let status: CfVoiceRecorderStatus
  let duration: Duration
  let levels: [Double]
  let labels: CfVoiceRecorderLabels
  let onSend: () -> Void
  let onCancel: () -> Void

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - levels: The loudness from 0 to 1 with the newest one at the end, for example ten in a second.
  ///   - onCancel: Stop the recording and remove the recorder here.
  public init(
    _ status: CfVoiceRecorderStatus, duration: Duration = .zero, levels: [Double] = [],
    labels: CfVoiceRecorderLabels = CfVoiceRecorderLabels(), onSend: @escaping () -> Void,
    onCancel: @escaping () -> Void
  ) {
    self.status = status
    self.duration = duration
    self.levels = levels
    self.labels = labels
    self.onSend = onSend
    self.onCancel = onCancel
  }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusXl)
    HStack(spacing: metrics.space2) {
      Button(action: onCancel) { Text(labels.cancel) }
        .buttonStyle(.cf(.ghost, size: .sm))
        .keyboardShortcut(.cancelAction)
      if status == .recording {
        Circle().fill(.cf(\.danger)).frame(width: metrics.space2, height: metrics.space2)
          .accessibilityHidden(true)
        Text(duration, format: .time(pattern: .minuteSecond))
          .monospacedDigit()
          .cfFont(\.fontSm)
          .foregroundStyle(.cf(\.text))
          .fixedSize()
        VoiceLevels(levels: levels).frame(maxWidth: .infinity)
      } else {
        Text(message)
          .cfFont(\.fontSm)
          .foregroundStyle(.cf(status == .unavailable ? \.danger : \.text))
          .frame(maxWidth: .infinity, alignment: .leading)
      }
      Button(action: onSend) {
        Label {
          Text(labels.send)
        } icon: {
          Image(systemName: "arrow.up")
        }
      }
      .buttonStyle(.cfIcon(.primary))
      .disabled(status != .recording)
    }
    .padding(metrics.space1)
    .background(.cf(\.surfaceRaised), in: shape)
    .overlay { shape.strokeBorder(.cf(\.borderStrong)).allowsHitTesting(false) }
    .frame(maxWidth: 704)
    .cfArea(Text(labels.recorder))
    .cfAnnounces(status == .recording ? nil : message)
  }

  private var message: LocalizedStringResource {
    status == .unavailable ? labels.unavailable : labels.waiting
  }
}

/// The last levels that fit.
private struct VoiceLevels: View {
  let levels: [Double]

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.layoutDirection) private var direction

  var body: some View {
    Canvas { context, size in
      let last = levels.suffix(Int(size.width / 5)).reversed()
      for (index, level) in last.enumerated() {
        let height = max(2, min(max(level, 0), 1) * size.height)
        let x = size.width - Double(index + 1) * 5
        let bar = CGRect(
          x: direction == .leftToRight ? x : size.width - x - 2, y: (size.height - height) / 2, width: 2,
          height: height)
        context.fill(Path(bar), with: .style(.cf(\.accent)))
      }
    }
    .frame(height: metrics.space6)
    .accessibilityHidden(true)
  }
}
