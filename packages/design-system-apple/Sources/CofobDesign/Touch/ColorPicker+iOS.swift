#if os(iOS)
  import SwiftUI

  extension View {
    func cfColorKeyboard() -> some View { textInputAutocapitalization(.never).keyboardType(.asciiCapable) }

    /// The color picker of the OS: a sheet on an iPhone and a popover on an iPad.
    /// - Parameter onCommit: Runs at the end of each change.
    func cfColorPicker(
      isPresented: Binding<Bool>, title: LocalizedStringResource, color: Binding<Color>,
      onCommit: @escaping () -> Void
    ) -> some View {
      popover(isPresented: isPresented) {
        CfColorPicker(isPresented: isPresented, title: title, color: color, onCommit: onCommit)
          .ignoresSafeArea()
          .frame(minWidth: 320, minHeight: 560)
          .presentationCompactAdaptation(.sheet)
          .presentationDetents([.fraction(0.75), .large])
      }
    }
  }

  /// `ColorPicker` of SwiftUI has only its own round button.
  private struct CfColorPicker: UIViewControllerRepresentable {
    @Binding var isPresented: Bool
    let title: LocalizedStringResource
    @Binding var color: Color
    let onCommit: () -> Void

    func makeUIViewController(context: Context) -> UIColorPickerViewController {
      let picker = UIColorPickerViewController()
      picker.supportsAlpha = false
      picker.title = String(localized: title)
      picker.selectedColor = UIColor(color)
      picker.delegate = context.coordinator
      return picker
    }

    func updateUIViewController(_ picker: UIColorPickerViewController, context: Context) {
      context.coordinator.picker = self
    }

    func makeCoordinator() -> Coordinator { Coordinator(picker: self) }

    final class Coordinator: NSObject, UIColorPickerViewControllerDelegate {
      var picker: CfColorPicker
      init(picker: CfColorPicker) { self.picker = picker }

      func colorPickerViewController(
        _ controller: UIColorPickerViewController, didSelect color: UIColor, continuously: Bool
      ) {
        picker.color = Color(color)
        if !continuously { picker.onCommit() }
      }

      func colorPickerViewControllerDidFinish(_ controller: UIColorPickerViewController) {
        picker.isPresented = false
      }
    }
  }
#endif
