import CofobDesign
import SwiftUI

struct AudioPlayerPage: View {
  @State private var player = CfAVPlayer(url: SampleMedia.tone)

  private var status: String {
    if player.isPlaying { return "Playing" }
    if player.position == .zero { return "Not started" }
    return player.position == player.duration ? "Finished" : "Paused"
  }

  var body: some View {
    Examples {
      Example("Basic") {
        CfAudioPlayer(url: SampleMedia.tone)
      }
      Example("Duration before loading") {
        CfAudioPlayer(url: SampleMedia.tone, durationHint: .seconds(2))
      }
      Example("Playback events") {
        VStack(alignment: .leading, spacing: 8) {
          CfAudioPlayer(player)
          Text(status)
        }
      }
      Example("Translated labels") {
        CfAudioPlayer(
          url: SampleMedia.tone,
          labels: CfAudioPlayerLabels(
            play: "Abspielen", pause: "Pause", timeline: "Position", mute: "Stummschalten",
            unmute: "Ton einschalten", volume: "Lautstärke"))
      }
      Example("Disabled") {
        CfAudioPlayer(url: SampleMedia.tone).disabled(true)
      }
      Example("Voice message") {
        CfAudioPlayer(
          url: SampleMedia.tone, durationHint: .seconds(2),
          waveform: [
            0.1, 0.4, 0.7, 0.5, 0.9, 0.6, 0.3, 0.5, 0.8, 1, 0.7, 0.4, 0.2, 0.5, 0.6, 0.3, 0.1, 0.4, 0.6, 0.2,
          ],
          labels: CfAudioPlayerLabels(play: "Play voice message", pause: "Pause voice message"))
      }
    }
  }
}
