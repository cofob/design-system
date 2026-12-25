import SwiftUI

/// Panes with lines between them that change their sizes. On the Mac it is an `HSplitView` or a `VSplitView`.
///
/// ```swift
/// CfSplitter {
///   Notes().cfPaneLabel("Notes").cfPaneWidth($width, in: 160...400)
///   Editor().cfPaneMinWidth(200)
/// }
/// ```
///
/// The last pane without a size takes the space that remains. For the navigation of an app use `NavigationSplitView`.
public struct CfSplitter<Content: View>: View {
  let axis: Axis
  let content: Content

  /// - Parameter axis: With `.vertical` the panes are below each other.
  public init(_ axis: Axis = .horizontal, @ViewBuilder content: () -> Content) {
    self.axis = axis
    self.content = content()
  }

  public var body: some View {
    #if os(macOS)
      switch axis {
      case .horizontal: HSplitView { content }
      case .vertical: VSplitView { content }
      }
    #else
      CfTouchSplitter(axis: axis, content: content)
    #endif
  }
}

extension View {
  /// The name of a pane of a `CfSplitter` for assistive apps.
  public func cfPaneLabel(_ label: LocalizedStringResource) -> some View {
    accessibilityElement(children: .contain)
      .accessibilityLabel(Text(label))
      .containerValue(\.cfPaneLabel, label)
  }

  /// The smallest width of a pane that takes the space that remains in a horizontal `CfSplitter`.
  public func cfPaneMinWidth(_ width: Double = 40) -> some View {
    #if os(macOS)
      frame(minWidth: width, maxWidth: .infinity)
    #else
      containerValue(\.cfPaneMinimum, width)
    #endif
  }

  /// The smallest height of a pane that takes the space that remains in a vertical `CfSplitter`.
  public func cfPaneMinHeight(_ height: Double = 40) -> some View {
    #if os(macOS)
      frame(minHeight: height, maxHeight: .infinity)
    #else
      containerValue(\.cfPaneMinimum, height)
    #endif
  }
}

extension ContainerValues {
  @Entry var cfPaneLabel: LocalizedStringResource?
  @Entry var cfPaneMinimum = 40.0
}
