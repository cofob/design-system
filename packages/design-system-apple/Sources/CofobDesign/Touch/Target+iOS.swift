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

    /// Gives the text of a field the height of a target for VoiceOver, without a change of the layout.
    func cfFieldTarget() -> some View { modifier(CfFieldTarget()) }
  }

  private struct CfTarget: ViewModifier {
    @Environment(\.self) private var environment

    func body(content: Content) -> some View {
      let size = CfPlatform.targetSize(in: environment)
      // A stock control has a smaller frame for VoiceOver without the shape.
      content.contentShape(.accessibility, TargetShape(width: size, height: size))
        .frame(minWidth: size, minHeight: size)
    }
  }

  private struct CfFieldTarget: ViewModifier {
    @Environment(\.self) private var environment

    func body(content: Content) -> some View {
      content.contentShape(.accessibility, TargetShape(height: CfPlatform.targetSize(in: environment)))
    }
  }

  /// The area of a view, at least as large as a target.
  private struct TargetShape: Shape {
    var width = 0.0
    let height: Double

    func path(in rect: CGRect) -> Path {
      Path(rect.insetBy(dx: min(0, (rect.width - width) / 2), dy: min(0, (rect.height - height) / 2)))
    }
  }

  private struct CfTargetOverflow: ViewModifier {
    @Environment(\.self) private var environment

    func body(content: Content) -> some View {
      let height = CfPlatform.targetSize(in: environment)
      content.contentShape([.interaction, .accessibility], TargetShape(height: height))
    }
  }

  extension View {
    /// Gives a button inside a field the height of a target, without a change of the layout. The field around it
    /// has at least the same height.
    func cfTargetOverflow() -> some View { modifier(CfTargetOverflow()) }

    /// Runs the action of a stock control for a tap on the part of the target that the control does not cover.
    func cfTargetTap(_ action: @escaping () -> Void) -> some View {
      contentShape(.rect).onTapGesture(perform: action)
    }
  }
#endif
