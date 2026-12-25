#if os(macOS)
  import SwiftUI

  extension View {
    /// Makes the area of a control large enough for a finger. A pointer needs no more than the control.
    func cfTarget() -> some View { self }
  }
#endif
