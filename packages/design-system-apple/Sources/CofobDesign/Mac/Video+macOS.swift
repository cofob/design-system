#if os(macOS)
  import AVFoundation
  import SwiftUI

  /// The picture of a video without controls.
  struct CfVideoPicture: NSViewRepresentable {
    let player: AVPlayer

    final class Picture: NSView {
      let playerLayer = AVPlayerLayer()

      init() {
        super.init(frame: .zero)
        layer = playerLayer
        wantsLayer = true
        setAccessibilityElement(false)
      }

      required init?(coder: NSCoder) { nil }

      /// The controls above it get the clicks.
      override func hitTest(_ point: NSPoint) -> NSView? { nil }
    }

    func makeNSView(context: Context) -> Picture { Picture() }

    func updateNSView(_ view: Picture, context: Context) { view.playerLayer.player = player }

    static func dismantleNSView(_ view: Picture, coordinator: ()) { view.playerLayer.player = nil }
  }

  extension View {
    /// Shows content in a window that fills the screen. Escape closes it.
    func cfFullScreen(isPresented: Binding<Bool>, @ViewBuilder content: () -> some View) -> some View {
      background { CfFullScreen(isPresented: isPresented, content: content()) }
    }
  }

  private struct CfFullScreen<Content: View>: NSViewRepresentable {
    @Binding var isPresented: Bool
    let content: Content

    func makeCoordinator() -> CfFullScreenWindow { CfFullScreenWindow() }

    func makeNSView(context: Context) -> NSView { NSView() }

    func updateNSView(_ view: NSView, context: Context) {
      let window = context.coordinator
      window.close = { isPresented = false }
      if isPresented {
        let content = content.cfOnEscape { isPresented = false }.environment(\.self, context.environment)
        window.show(AnyView(content), from: view.window)
      } else {
        window.hide()
      }
    }

    static func dismantleNSView(_ view: NSView, coordinator: CfFullScreenWindow) { coordinator.hide() }
  }

  @MainActor private final class CfFullScreenWindow: NSObject, NSWindowDelegate {
    var close: () -> Void = {}
    private var window: NSWindow?
    private var host: NSHostingView<AnyView>?
    private weak var parent: NSWindow?

    func show(_ content: AnyView, from parent: NSWindow?) {
      if let host {
        host.rootView = content
        return
      }
      guard let screen = parent?.screen ?? .main else { return }
      let window = NSWindow(
        contentRect: parent?.frame ?? screen.visibleFrame,
        styleMask: [.titled, .closable, .resizable, .fullSizeContentView], backing: .buffered, defer: false)
      let host = NSHostingView(rootView: content)
      window.isReleasedWhenClosed = false
      window.collectionBehavior = .fullScreenPrimary
      window.titlebarAppearsTransparent = true
      window.titleVisibility = .hidden
      window.backgroundColor = .black
      window.contentView = host
      window.delegate = self
      self.window = window
      self.host = host
      self.parent = parent
      window.makeKeyAndOrderFront(nil)
      window.toggleFullScreen(nil)
    }

    func hide() {
      guard let window else { return }
      if window.styleMask.contains(.fullScreen) { window.toggleFullScreen(nil) } else { finish() }
    }

    func windowDidExitFullScreen(_ notification: Notification) { finish() }
    func windowDidFailToEnterFullScreen(_ window: NSWindow) { finish() }
    func windowWillClose(_ notification: Notification) { finish() }

    private func finish() {
      guard let window else { return }
      self.window = nil
      host = nil
      window.delegate = nil
      window.close()
      parent?.makeKeyAndOrderFront(nil)
      close()
    }
  }
#endif
