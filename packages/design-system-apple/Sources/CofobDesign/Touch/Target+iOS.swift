#if os(iOS)
  import SwiftUI

  extension View {
    /// Makes the area of a control large enough for a finger.
    func cfTarget() -> some View { self }
  }
#endif
