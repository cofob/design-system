#if os(macOS)
  import SwiftUI

  extension View {
    /// Makes the area of a control large enough for a finger. A pointer needs no more than the control.
    func cfTarget() -> some View { self }

    /// Makes the accessibility frame of a text field as high as the control.
    func cfFieldTarget() -> some View { self }
  }

  extension View {
    /// The target of a stock control is the control.
    func cfTargetTap(_ action: @escaping () -> Void) -> some View { self }
  }
#endif
