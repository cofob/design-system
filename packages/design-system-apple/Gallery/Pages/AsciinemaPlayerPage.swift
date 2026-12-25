import CofobAsciinema
import CofobDesign
import SwiftUI

struct AsciinemaPlayerPage: View {
  @State private var player = CfAsciinemaPlayerState(recording: checks)
  @State private var missing = CfAsciinemaPlayerState {
    try await Task.sleep(for: .seconds(1))
    throw URLError(.fileDoesNotExist)
  }

  var body: some View {
    Examples {
      Example("Basic") {
        CfAsciinemaPlayer(recording: checks, label: "Checks", options: CfAsciinemaOptions(poster: "npt:2"))
      }
      Example("Playback options") {
        CfAsciinemaPlayer(
          recording: checks, label: "Slow checks",
          options: CfAsciinemaOptions(loop: .times(2), speed: 0.5, poster: "npt:1.5"))
      }
      Example("Inline recording") {
        CfAsciinemaPlayer(
          recording: #"""
            {"version":2,"width":60,"height":4}
            [0.2,"o","$ npm test\r\n"]
            [1.2,"o","214 tests passed\r\n"]
            """#, label: "Tests", options: CfAsciinemaOptions(poster: "npt:2"))
      }
      Example("Control from code") {
        VStack(alignment: .leading, spacing: 12) {
          CfAsciinemaPlayer(
            player, label: "Controlled checks",
            options: CfAsciinemaOptions(poster: "npt:0.5", controls: false))
          HStack {
            Button("Play") { player.play() }.buttonStyle(.cf(size: .sm))
            Button("Pause") { player.pause() }.buttonStyle(.cf(.secondary, size: .sm))
            Button("Skip to the end") { player.seekToEnd() }.buttonStyle(.cf(.secondary, size: .sm))
          }
        }
      }
      Example("Loading and errors") {
        VStack(alignment: .leading, spacing: 12) {
          CfAsciinemaPlayer(
            missing, label: "Checks with a fallback",
            labels: CfAsciinemaPlayerLabels(
              loading: "Loading the recording", error: "Recording unavailable",
              fallback: "Download the recording")
          ) {}
          Text("Player: \(String(describing: missing.status))")
        }
      }
    }
  }
}

/// The same recording as on design.cofob.dev.
private let checks = #"""
  {"version":2,"width":72,"height":9}
  [0.05,"o","\u001b[1;36mcofob design system\u001b[0m\r\n"]
  [0.25,"o","$ npm run check\r\n"]
  [0.65,"o","\u001b[32m✓\u001b[0m semantic CSS contract\r\n"]
  [1.05,"o","\u001b[32m✓\u001b[0m Native adapter\r\n"]
  [1.35,"o","\u001b[32m✓\u001b[0m React adapter\r\n"]
  [1.65,"o","\u001b[32m✓\u001b[0m Svelte adapter\r\n"]
  [2.05,"o","\r\n\u001b[1;34mAll checks passed.\u001b[0m\r\n"]
  """#
