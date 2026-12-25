import CofobDesign
import SwiftUI

struct VideoPlayerPage: View {
  @State private var greeting = CfAVPlayer(
    url: SampleMedia.video, subtitles: "WEBVTT\n\n00:00.000 --> 00:02.000\nHello!")
  @State private var loop = CfAVPlayer(url: SampleMedia.video, volume: 0, isLooping: true)

  var body: some View {
    Examples {
      Example("Basic") {
        CfVideoPlayer(url: SampleMedia.video, label: "A ball jumps")
      }
      Example("Caption") {
        CfVideoPlayer(
          url: SampleMedia.video, label: "Animated ball", caption: "A ball that jumps two times.",
          durationHint: .seconds(2))
      }
      Example("Poster and subtitles") {
        CfVideoPlayer(greeting, label: "Greeting", poster: SampleImage.day)
      }
      Example("Aspect ratio") {
        CfVideoPlayer(url: SampleMedia.video, label: "Wide video", aspectRatio: 21 / 9)
      }
      Example("Muted loop") {
        CfVideoPlayer(loop, label: "Silent loop")
      }
      Example("Translated labels") {
        CfVideoPlayer(
          url: SampleMedia.video, label: "Ein Ball springt",
          labels: CfVideoPlayerLabels(
            play: "Abspielen", pause: "Pause", timeline: "Position", mute: "Stummschalten",
            unmute: "Ton einschalten", volume: "Lautstärke", fullscreen: "Vollbild",
            exitFullscreen: "Vollbild beenden"))
      }
      Example("Disabled") {
        CfVideoPlayer(url: SampleMedia.video, label: "Unavailable video").disabled(true)
      }
    }
  }
}
