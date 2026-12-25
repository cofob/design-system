#if os(iOS)
  import SwiftUI

  extension CfPlatform {
    static let hasPhotoLibrary = true

    /// An app without this text in its Info.plist stops when it opens the camera.
    @MainActor static var hasCamera: Bool {
      UIImagePickerController.isSourceTypeAvailable(.camera)
        && Bundle.main.object(forInfoDictionaryKey: "NSCameraUsageDescription") != nil
    }
  }

  extension View {
    func cfCamera(isPresented: Binding<Bool>, action: @escaping (URL) -> Void) -> some View {
      fullScreenCover(isPresented: isPresented) {
        CfCamera(isPresented: isPresented, action: action).ignoresSafeArea()
      }
    }
  }

  /// The camera of the OS for one photo.
  private struct CfCamera: UIViewControllerRepresentable {
    @Binding var isPresented: Bool
    let action: (URL) -> Void

    func makeUIViewController(context: Context) -> UIImagePickerController {
      let camera = UIImagePickerController()
      camera.sourceType = .camera
      camera.delegate = context.coordinator
      return camera
    }

    func updateUIViewController(_ camera: UIImagePickerController, context: Context) {
      context.coordinator.camera = self
    }

    func makeCoordinator() -> Coordinator { Coordinator(camera: self) }

    final class Coordinator: NSObject, UIImagePickerControllerDelegate, UINavigationControllerDelegate {
      var camera: CfCamera
      init(camera: CfCamera) { self.camera = camera }

      func imagePickerController(
        _ picker: UIImagePickerController,
        didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]
      ) {
        camera.isPresented = false
        guard let data = (info[.originalImage] as? UIImage)?.jpegData(compressionQuality: 0.9) else { return }
        let name = "Photo \(Date.now.formatted(.iso8601.timeSeparator(.omitted))).jpg"
        let file = URL.temporaryDirectory.appending(path: name)
        if (try? data.write(to: file)) != nil { camera.action(file) }
      }

      func imagePickerControllerDidCancel(_ picker: UIImagePickerController) { camera.isPresented = false }
    }
  }
#endif
