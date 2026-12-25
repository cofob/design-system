#if os(iOS)
  import SwiftUI

  extension EnvironmentValues {
    @Entry var cfDenseTargets = false
  }

  extension View {
    /// Allows targets of 28 pt in this part, for a table or a tool panel. It works only with the density `dense`
    /// and in a wide layout. All other targets are 44 pt.
    public func cfDenseTargets(_ enabled: Bool = true) -> some View {
      environment(\.cfDenseTargets, enabled)
    }

    /// Makes the area of a control large enough for a finger. The area takes part in the layout, so the areas of
    /// neighbors do not overlap.
    func cfTarget() -> some View { modifier(CfTarget()) }
  }

  private struct CfTarget: ViewModifier {
    @Environment(\.self) private var environment

    func body(content: Content) -> some View {
      let size = CfPlatform.targetSize(in: environment)
      content.frame(minWidth: size, minHeight: size)
    }
  }
#endif
