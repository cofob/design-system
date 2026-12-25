import SwiftUI

public enum CfListVariant: String, Sendable, CaseIterable {
  case plain, divided, bordered
}

/// Rows with a title, details, and actions on a page. The page scrolls, and only the visible rows exist.
///
/// For a list that scrolls itself, selects rows, or has swipe actions, put `CfListRow` in a stock `List` with
/// `cfListStyle()`.
public struct CfList<Content: View>: View {
  let label: LocalizedStringResource?
  let variant: CfListVariant
  let content: Content

  @Environment(\.cfMetrics) private var metrics

  /// - Parameter label: The name of the list for assistive apps.
  public init(
    _ label: LocalizedStringResource? = nil, variant: CfListVariant = .divided,
    @ViewBuilder content: () -> Content
  ) {
    self.label = label
    self.variant = variant
    self.content = content()
  }

  public var body: some View {
    LazyVStack(alignment: .leading, spacing: 0) {
      Group(subviews: content) { rows in
        ForEach(rows) { row in
          row
            .padding(.vertical, variant == .plain ? metrics.space2 : metrics.space3)
            .padding(.horizontal, variant == .bordered ? metrics.space4 : 0)
            .overlay(alignment: .top) {
              if variant != .plain, row.id != rows.first?.id {
                Rectangle().fill(.cf(\.border)).frame(height: 1)
              }
            }
        }
      }
    }
    .overlay {
      if variant == .bordered {
        RoundedRectangle(cornerRadius: metrics.radiusLg).strokeBorder(.cf(\.border)).allowsHitTesting(false)
      }
    }
    // A lazy stack is an element of the Mac also without a name.
    .cfArea(label.map { Text($0) } ?? Text("List", bundle: .module))
  }
}

/// A row of a `CfList` or a stock `List`:
///
/// ```swift
/// CfListRow("Photos", description: "1,204 files", destination: photos) {
///   Text("18 GB")
/// } leading: {
///   Image(systemName: "photo")
/// }
/// ```
///
/// With a destination or `onOpen`, the whole row is the link, except for the controls at its end.
public struct CfListRow<Title: View, Leading: View, Trailing: View>: View {
  let title: Title
  let description: Text?
  let destination: URL?
  var action: (() -> Void)?
  let leading: Leading
  let trailing: Trailing

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.openURL) private var openURL
  @Environment(\.dynamicTypeSize) private var textSize

  public init(
    _ title: LocalizedStringResource, description: LocalizedStringResource? = nil, destination: URL? = nil,
    @ViewBuilder trailing: () -> Trailing = { EmptyView() },
    @ViewBuilder leading: () -> Leading = { EmptyView() }
  ) where Title == Text {
    self.init(
      Text(title), description: description.map { Text($0) }, destination: destination, trailing: trailing,
      leading: leading)
  }

  public init(
    _ title: Title, description: Text? = nil, destination: URL? = nil,
    @ViewBuilder trailing: () -> Trailing = { EmptyView() },
    @ViewBuilder leading: () -> Leading = { EmptyView() }
  ) {
    self.title = title
    self.description = description
    self.destination = destination
    self.leading = leading()
    self.trailing = trailing()
  }

  /// Runs an action for a click on the row.
  public func onOpen(_ action: @escaping () -> Void) -> CfListRow {
    var row = self
    row.action = action
    return row
  }

  public var body: some View {
    // The content at the end leaves no space for large text.
    let layout =
      textSize.isAccessibilitySize
      ? AnyLayout(VStackLayout(alignment: .leading, spacing: metrics.space1))
      : AnyLayout(HStackLayout(spacing: metrics.space3))
    layout {
      if let open {
        Button(action: open) { text }
          .buttonStyle(CfRowButtonStyle(isLink: destination != nil))
      } else {
        text
      }
      HStack(spacing: metrics.space2) { trailing }
        .foregroundStyle(.cfRow(\.textMuted))
        .cfFont(\.fontSm)
    }
    .modifier(CfRowTap(action: open))
  }

  private var open: (() -> Void)? {
    if let destination { return { openURL(destination) } }
    return action
  }

  private var text: some View {
    HStack(spacing: metrics.space3) {
      leading
        .foregroundStyle(.cfRow(\.textMuted))
        .cfFont(\.fontLg)
        .frame(minWidth: Leading.self == EmptyView.self ? 0 : metrics.icon5)
        .accessibilityHidden(true)
      VStack(alignment: .leading, spacing: 0) {
        title.modifier(CfRowTitle())
        if let description {
          description.cfFont(\.fontSm).foregroundStyle(.cfRow(\.textMuted))
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
    }
    .accessibilityElement(children: .combine)
  }
}

extension View {
  /// Gives a stock `List` with `CfListRow` the colors and the row height of the design system.
  public func cfListStyle() -> some View { modifier(CfStockList()) }
}

private struct CfStockList: ViewModifier {
  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    content
      .listStyle(.plain)
      .scrollContentBackground(.hidden)
      .environment(\.defaultMinListRowHeight, max(metrics.rowHeightMd, metrics.targetSize))
  }
}

/// A click next to the button of the row. The button has the keyboard focus and the name.
///
/// There is no `if` around the content. With it, a stock `List` makes all rows to count their views.
private struct CfRowTap: ViewModifier {
  let action: (() -> Void)?

  @State private var isHovered = false

  func body(content: Content) -> some View {
    content
      .contentShape(.rect)
      .gesture(TapGesture().onEnded { action?() }, isEnabled: action != nil)
      .onHover { isHovered = $0 && action != nil }
      .environment(\.cfRowLink, action == nil ? .none : isHovered ? .active : .link)
  }
}

private enum CfRowLink { case none, link, active }

extension EnvironmentValues {
  @Entry fileprivate var cfRowLink = CfRowLink.none
}

private struct CfRowTitle: ViewModifier {
  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfRowLink) private var link

  func body(content: Content) -> some View {
    let isLink = link != .none && theme.style == .cofob
    content
      .cfFont(\.fontMd, weight: .medium)
      .underline(link == .active && isLink)
      .foregroundStyle(.cfRow(!isLink ? \.textStrong : link == .active ? \.accentHover : \.accent))
  }
}

private struct CfRowButtonStyle: ButtonStyle {
  let isLink: Bool

  func makeBody(configuration: Configuration) -> some View {
    CfRowButton(isLink: isLink, label: configuration.label)
  }
}

private struct CfRowButton: View {
  let isLink: Bool
  let label: ButtonStyleConfiguration.Label

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isFocused) private var isFocused

  var body: some View {
    label
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusXs)
      .cfTarget()
      .contentShape(.rect)
      .focusEffectDisabled()
      .accessibilityRemoveTraits(isLink ? .isButton : [])
      .accessibilityAddTraits(isLink ? .isLink : [])
  }
}
