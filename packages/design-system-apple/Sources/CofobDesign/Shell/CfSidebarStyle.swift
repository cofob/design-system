import SwiftUI

extension View {
  /// The font and the colors for the `List` in the sidebar of a `NavigationSplitView`:
  ///
  /// ```swift
  /// List(selection: $page) {
  ///   Section("Guides", isExpanded: $showsGuides) {
  ///     Label("Inbox", systemImage: "tray").badge(12).tag(Page.inbox)
  ///   }
  /// }
  /// .cfSidebarStyle()
  /// ```
  ///
  /// The OS draws the background and the selection. Put a header or a footer in `safeAreaBar(edge:)`.
  public func cfSidebarStyle() -> some View { modifier(CfSidebarStyle()) }
}

private struct CfSidebarStyle: ViewModifier {
  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    content
      .listStyle(.sidebar)
      .cfFocusOnClick()
      .cfFont(\.fontMd)
      .environment(\.defaultMinListRowHeight, max(metrics.controlHeightSm, metrics.targetSize))
      // The header of a section opens and closes it.
      .environment(\.defaultMinListHeaderHeight, metrics.targetSize)
  }
}
