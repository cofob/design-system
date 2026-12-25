import SwiftUI

/// If an animated picture plays.
public enum CfStickerPlayback: String, Sendable, CaseIterable {
  /// Plays unless the person turned the animations off.
  case auto
  /// Shows only the first frame.
  case `static`
}

/// The setting for all stickers and emoji of the app.
public enum CfAnimatedStickers {
  /// The key of the setting in `UserDefaults`.
  public static let key = "cf-animated-stickers"
}

/// The picture of a sticker or an emoji in a square.
struct StickerPicture: View {
  let file: CfStickerFile
  let size: Double
  var playback = CfStickerPlayback.auto
  var isTemplate = false
  var placeholder: Image?

  @State private var frame: CGImage?
  @State private var isVisible = true
  @AppStorage(CfAnimatedStickers.key) private var isEnabled = true
  @Environment(\.accessibilityPlayAnimatedImages) private var playsAnimatedImages
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @Environment(\.cfRepeats) private var repeats
  @Environment(\.cfStickerLoader) private var loader
  @Environment(\.displayScale) private var displayScale

  private struct Request: Equatable {
    let file: CfStickerFile
    let pixels: Int
    let plays: Bool
    let isVisible: Bool
  }

  var body: some View {
    Group {
      if let frame {
        Image(decorative: frame, scale: displayScale)
          .renderingMode(isTemplate ? .template : .original)
          .resizable()
          .scaledToFit()
      } else if let placeholder {
        placeholder.resizable().scaledToFit()
      } else {
        Color.clear
      }
    }
    .frame(width: size, height: size)
    .onScrollVisibilityChange(threshold: 0.01) { isVisible = $0 }
    .task(id: request) { await load(request) }
  }

  private var request: Request {
    Request(
      file: file, pixels: Int((size * displayScale).rounded(.up)),
      plays: playback == .auto && isEnabled && playsAnimatedImages && !reduceMotion && repeats,
      isVisible: isVisible)
  }

  private func load(_ request: Request) async {
    guard request.pixels > 0, request.isVisible || frame == nil else { return }
    if frame == nil || !request.plays {
      let first = await firstFrame(request)
      // An old load must not remove the picture of the next one.
      guard !Task.isCancelled else { return }
      frame = first
    }
    guard request.plays, request.isVisible, !Task.isCancelled else { return }
    guard let frames = await frames(request.file.url), frames.count > 1 else { return }
    var end = ContinuousClock.now
    while !Task.isCancelled {
      for index in 0..<frames.count {
        guard let image = await frames.image(at: index, size: request.pixels), !Task.isCancelled else {
          return
        }
        frame = image
        // A late frame does not make the next ones faster.
        end = max(end, .now) + (await frames.duration(at: index))
        try? await Task.sleep(until: end)
      }
    }
  }

  private func firstFrame(_ request: Request) async -> CGImage? {
    for url in [request.file.firstFrame, request.file.url] {
      if let image = await frames(url)?.image(at: 0, size: request.pixels) { return image }
    }
    return nil
  }

  private func frames(_ url: URL?) async -> StickerFrames? {
    guard let url, let data = try? await loader.load(url) else { return nil }
    return StickerFrames(data)
  }
}
