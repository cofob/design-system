import CofobDesign
import SwiftUI

struct VoiceRecorderPage: View {
  @State private var isOpen = false
  @State private var isGermanOpen = false

  var body: some View {
    Examples {
      Example("Basic") {
        if isOpen {
          SampleRecorder { isOpen = false }
        } else {
          Button("Record") { isOpen = true }.buttonStyle(.cf())
        }
      }
      Example("Translated") {
        if isGermanOpen {
          CfVoiceRecorder(
            .unavailable,
            labels: CfVoiceRecorderLabels(
              recorder: "Sprachnachricht", waiting: "Warten auf das Mikrofon", cancel: "Abbrechen",
              send: "Senden", unavailable: "Das Mikrofon ist nicht verfügbar.")
          ) {
          } onCancel: {
            isGermanOpen = false
          }
        } else {
          Button("Aufnehmen") { isGermanOpen = true }.buttonStyle(.cf())
        }
      }
    }
  }
}

/// The gallery does not use the microphone.
private struct SampleRecorder: View {
  let close: () -> Void

  @State private var levels: [Double] = []

  var body: some View {
    CfVoiceRecorder(
      levels.isEmpty ? .waiting : .recording, duration: .milliseconds(100 * levels.count), levels: levels,
      onSend: close, onCancel: close
    )
    .task {
      while (try? await Task.sleep(for: .milliseconds(100))) != nil {
        levels.append(0.5 + 0.5 * sin(Double(levels.count)) * cos(Double(levels.count) / 7))
      }
    }
  }
}
