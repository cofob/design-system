import SwiftUI

/// The path to the current page. The last view is the current page, the others are links or buttons:
///
/// ```swift
/// CfBreadcrumbs {
///   Link("Home", destination: home)
///   Text("Guides")
/// }
/// ```
public struct CfBreadcrumbs<Content: View>: View {
  let label: LocalizedStringResource?
  let content: Content

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.dynamicTypeSize) private var textSize

  public init(label: LocalizedStringResource? = nil, @ViewBuilder content: () -> Content) {
    self.label = label
    self.content = content()
  }

  public var body: some View {
    InlineLayout(gap: metrics.space2, lineGap: metrics.space1, align: .baseline, justify: .start) {
      Group(subviews: content.buttonStyle(.cfBreadcrumb)) { parts in
        ForEach(parts) { part in
          let isLast = part.id == parts.last?.id
          HStack(alignment: .firstTextBaseline, spacing: metrics.space2) {
            part
              .fontWeight(isLast ? .semibold : nil)
              .modifier(CurrentPage(isCurrent: isLast))
              // A name that is shorter than the screen does not break.
              .fixedSize(horizontal: !isLast && !textSize.isAccessibilitySize, vertical: false)
              .layoutPriority(1)
            if !isLast { separator.fixedSize().accessibilityHidden(true) }
          }
        }
      }
    }
    .cfFont(\.fontSm)
    .accessibilityElement(children: .contain)
    .accessibilityLabel(label.map { Text($0) } ?? Text("Breadcrumb", bundle: .module))
  }

  @ViewBuilder private var separator: some View {
    switch theme.style {
    case .cofob: Text(verbatim: "/").foregroundStyle(.cf(\.textSubtle))
    // The sign between the folders in the path bar of the OS. It turns in right-to-left layouts.
    case .system: Image(systemName: "chevron.forward").imageScale(.small).foregroundStyle(.tertiary)
    }
  }
}

private struct CurrentPage: ViewModifier {
  let isCurrent: Bool

  @Environment(\.dynamicTypeSize) private var textSize

  func body(content: Content) -> some View {
    if isCurrent {
      content.cfFont(\.fontSm, weight: .semibold).foregroundStyle(.cf(\.textStrong))
        .lineLimit(textSize.isAccessibilitySize ? nil : 1)
    } else {
      content
    }
  }
}

private struct CfBreadcrumbStyle: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View { CfBreadcrumbBody(label: configuration.label) }
}

extension ButtonStyle where Self == CfBreadcrumbStyle {
  fileprivate static var cfBreadcrumb: CfBreadcrumbStyle { CfBreadcrumbStyle() }
}

private struct CfBreadcrumbBody: View {
  let label: ButtonStyleConfiguration.Label

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isFocused) private var isFocused
  @State private var isHovered = false

  var body: some View {
    label
      .underline(theme.style == .cofob || isHovered)
      .foregroundStyle(.cf(isHovered ? \.accentHover : \.textMuted))
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusXs)
      .cfTarget()
      .contentShape(.rect)
      .onHover { isHovered = $0 }
      .focusEffectDisabled()
      .accessibilityRemoveTraits(.isButton)
      .accessibilityAddTraits(.isLink)
  }
}
