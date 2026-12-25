#if os(macOS)
  import SwiftUI

  extension CfPlatform {
    /// The file dialog of the Mac has the photo library.
    static let hasPhotoLibrary = false
    static let hasCamera = false
  }

  extension View {
    func cfCamera(isPresented: Binding<Bool>, action: @escaping (URL) -> Void) -> some View { self }
    func cfColorKeyboard() -> some View { self }

    /// The color panel of the Mac. It stays open next to the window.
    /// - Parameter onCommit: Runs half a second after the last change.
    func cfColorPicker(
      isPresented: Binding<Bool>, title: LocalizedStringResource, color: Binding<Color>,
      onCommit: @escaping () -> Void
    ) -> some View {
      modifier(CfColorPanel(isPresented: isPresented, color: color, onCommit: onCommit))
    }
  }

  private struct CfColorPanel: ViewModifier {
    @Binding var isPresented: Bool
    @Binding var color: Color
    let onCommit: () -> Void

    @State private var target = Target()

    func body(content: Content) -> some View {
      content
        .onChange(of: isPresented) {
          guard isPresented else { return }
          isPresented = false
          target.open(with: NSColor(color))
        }
        .onChange(of: target.color) {
          if let picked = target.color { color = Color(nsColor: picked) }
        }
        .task(id: target.color) {
          guard target.color != nil, (try? await Task.sleep(for: .milliseconds(500))) != nil else { return }
          onCommit()
        }
        .onDisappear { target.close() }
    }

    @MainActor @Observable final class Target: NSObject {
      private(set) var color: NSColor?

      func open(with color: NSColor) {
        let panel = NSColorPanel.shared
        panel.setTarget(nil)
        panel.showsAlpha = false
        panel.color = color
        panel.setTarget(self)
        panel.setAction(#selector(change))
        panel.orderFront(nil)
      }

      /// Another field can have the panel now.
      func close() {
        guard color != nil else { return }
        NSColorPanel.shared.setTarget(nil)
      }

      @objc private func change(_ panel: NSColorPanel) { color = panel.color }
    }
  }
#endif
