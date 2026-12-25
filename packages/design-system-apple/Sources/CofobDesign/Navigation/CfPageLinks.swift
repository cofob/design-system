import SwiftUI

/// The previous or the next page in `CfPageLinks`.
public struct CfPageLink: Sendable {
  let title: LocalizedStringResource
  let label: LocalizedStringResource?
  let destination: URL

  /// - Parameter label: The small text above the title. The default is "Previous" or "Next".
  public init(_ title: LocalizedStringResource, label: LocalizedStringResource? = nil, destination: URL) {
    self.title = title
    self.label = label
    self.destination = destination
  }
}

/// The links at the end of an article. The `openURL` action of the environment opens them, so an app can show its own
/// page.
public struct CfPageLinks: View {
  let label: LocalizedStringResource?
  let previous: CfPageLink?
  let next: CfPageLink?

  @Environment(\.cfMetrics) private var metrics

  /// - Parameter label: The name of the group for assistive apps.
  public init(_ label: LocalizedStringResource? = nil, previous: CfPageLink? = nil, next: CfPageLink? = nil) {
    self.label = label
    self.previous = previous
    self.next = next
  }

  public var body: some View {
    GridLayout(columns: nil, minColumnWidth: 160, gap: metrics.space4, align: .start) {
      if let previous {
        link(previous, text: Text("Previous", bundle: .module), alignment: .leading)
      }
      if let next {
        link(next, text: Text("Next", bundle: .module), alignment: .trailing)
      }
    }
    .cfArea(label.map { Text($0) } ?? Text("Previous and next page", bundle: .module))
  }

  private func link(_ link: CfPageLink, text: Text, alignment: HorizontalAlignment) -> some View {
    Link(destination: link.destination) {
      VStack(alignment: alignment, spacing: 0) {
        (link.label.map { Text($0) } ?? text).cfFont(\.fontSm).foregroundStyle(.cf(\.textMuted))
        Text(link.title).cfFont(\.fontMd, weight: .semibold).foregroundStyle(.cf(\.accent))
      }
      .multilineTextAlignment(alignment == .leading ? .leading : .trailing)
    }
    .buttonStyle(CfPageLinkStyle())
    .focusEffectDisabled()
    .frame(maxWidth: .infinity, alignment: alignment == .leading ? .leading : .trailing)
  }
}

private struct CfPageLinkStyle: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View { Face(configuration: configuration) }

  private struct Face: View {
    let configuration: ButtonStyleConfiguration

    @Environment(\.cfMetrics) private var metrics
    @Environment(\.isFocused) private var isFocused
    @State private var isHovered = false

    var body: some View {
      configuration.label
        .underline(isHovered)
        .opacity(configuration.isPressed ? 0.6 : 1)
        .cfFocusRing(isFocused, cornerRadius: metrics.radiusXs)
        .cfTarget()
        .contentShape(.rect)
        .onHover { isHovered = $0 }
    }
  }
}
