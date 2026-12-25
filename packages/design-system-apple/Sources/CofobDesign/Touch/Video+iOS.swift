#if os(iOS)
  import AVFoundation
  import SwiftUI

  /// The picture of a video without controls.
  struct CfVideoPicture: UIViewRepresentable {
    let player: AVPlayer

    final class Picture: UIView {
      override static var layerClass: AnyClass { AVPlayerLayer.self }
      var playerLayer: AVPlayerLayer? { layer as? AVPlayerLayer }
    }

    func makeUIView(context: Context) -> Picture {
      let view = Picture()
      view.isUserInteractionEnabled = false
      return view
    }

    func updateUIView(_ view: Picture, context: Context) { view.playerLayer?.player = player }

    static func dismantleUIView(_ view: Picture, coordinator: ()) { view.playerLayer?.player = nil }
  }

  extension View {
    /// Shows content on the whole screen. Escape on a keyboard closes it.
    func cfFullScreen(isPresented: Binding<Bool>, @ViewBuilder content: @escaping () -> some View)
      -> some View
    {
      fullScreenCover(isPresented: isPresented) {
        content().persistentSystemOverlays(.hidden).statusBarHidden()
          .cfOnEscape { isPresented.wrappedValue = false }
      }
    }
  }
#endif
