import SwiftUI

/// Buttons for one purpose.
///
/// For one choice of several use `CfSegmentedControl`.
public struct CfButtonGroup<Content: View>: View {
  let label: LocalizedStringResource
  let axis: Axis
  let attached: Bool
  let content: Content

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - label: The name of the group for assistive apps.
  ///   - attached: No space between the buttons. The `system` style has a `ControlGroup` then.
  public init(
    _ label: LocalizedStringResource, axis: Axis = .horizontal, attached: Bool = false,
    @ViewBuilder content: () -> Content
  ) {
    self.label = label
    self.axis = axis
    self.attached = attached
    self.content = content()
  }

  public var body: some View {
    Group {
      switch (attached, theme.style, axis) {
      case (false, _, .horizontal): CfInline(gap: .sm) { content }
      case (false, _, .vertical): VStack(spacing: metrics.space2) { content }
      #if os(macOS)
        case (true, .system, .horizontal):
          ControlGroup { content }
            .environment(\.cfInControlGroup, true)
            .controlSize(CfPlatform.controlSize(.md, density: theme.density))
            .fixedSize()
      #endif
      // A stock group on iOS is 32 pt high with each control size.
      case (true, _, .horizontal): HStack(spacing: theme.style == .cofob ? -1 : 1) { items }.fixedSize()
      case (true, _, .vertical): VStack(spacing: theme.style == .cofob ? -1 : 1) { items }.fixedSize()
      }
    }
    .accessibilityElement(children: .contain)
    .accessibilityLabel(Text(label))
  }

  private var items: some View {
    Group(subviews: content) { views in
      ForEach(views) { view in
        AttachedItem(
          view: view,
          attachment: CfButtonAttachment(
            axis: axis, isFirst: view.id == views.first?.id, isLast: view.id == views.last?.id))
      }
    }
  }
}

private struct AttachedItem: View {
  let view: Subview
  let attachment: CfButtonAttachment

  @State private var isRaised = false

  var body: some View {
    view
      .environment(\.cfAttachment, attachment)
      .onPreferenceChange(CfRaised.self) { isRaised = $0 }
      .zIndex(isRaised ? 1 : 0)
  }
}
