import SwiftUI

/// A large animated picture:
///
/// ```swift
/// CfAnimatedSticker(CfStickerFile(animation, firstFrame: picture), label: "A mouse straightens its tie")
/// ```
///
/// It shows the first frame with Reduce Motion, without Auto-Play Animated Images, and if the person turned off
/// `CfAnimatedStickerToggle`.
public struct CfAnimatedSticker: View {
  let file: CfStickerFile
  let label: String?
  let playback: CfStickerPlayback
  let placeholder: Image?

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.horizontalSizeClass) private var width

  /// - Parameters:
  ///   - label: The text for assistive apps. They skip a sticker without a text.
  ///   - placeholder: A picture until the first frame is there.
  public init(
    _ file: CfStickerFile, label: String?, playback: CfStickerPlayback = .auto,
    placeholder: Image? = nil
  ) {
    self.file = file
    self.label = label
    self.playback = playback
    self.placeholder = placeholder
  }

  public var body: some View {
    StickerPicture(
      file: file, size: CfSticker<EmptyView>.size(metrics, width), playback: playback,
      placeholder: placeholder
    )
    .cfPicture(label)
  }
}

extension View {
  /// One element with a name for assistive apps, or none without a name.
  func cfPicture(_ label: String?) -> some View {
    accessibilityElement()
      .accessibilityLabel(Text(verbatim: label ?? ""))
      .accessibilityAddTraits(.isImage)
      .accessibilityHidden(label == nil)
  }
}
