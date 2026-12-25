import SwiftUI

/// An area of an app window that fills its space. The bars stay visible while the content scrolls.
///
/// ```swift
/// CfPanel("Pages") {
///   PageList()
/// } toolbar: {
///   CfSearchField("Search pages", text: $query)
/// } footer: {
///   CfStatusBar { Text("8 pages") }
/// }
/// ```
///
/// Put panels in a stock `HSplitView` or `NavigationSplitView`.
public struct CfPanel<Content: View, Leading: View, Toolbar: View, Actions: View, Footer: View>: View {
  let title: Text?
  let description: Text?
  let scrollable: Bool
  let padded: Bool
  let content: Content
  let leading: Leading
  let toolbar: Toolbar
  let actions: Actions
  let footer: Footer

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - description: A line under the title, such as the state of a person.
  ///   - scrollable: Turn it off for content that scrolls itself, such as a `Table` or a `List`.
  ///   - padded: Space around the content.
  ///   - leading: An icon or an avatar before the title.
  ///   - toolbar: Controls that use the free space of the bar.
  ///   - actions: Buttons at the end of the bar.
  ///   - footer: A `CfStatusBar`, a `CfActionBar`, or a field.
  public init(
    _ title: LocalizedStringResource? = nil, description: LocalizedStringResource? = nil,
    scrollable: Bool = true, padded: Bool = true, @ViewBuilder content: () -> Content,
    @ViewBuilder leading: () -> Leading = { EmptyView() },
    @ViewBuilder toolbar: () -> Toolbar = { EmptyView() },
    @ViewBuilder actions: () -> Actions = { EmptyView() },
    @ViewBuilder footer: () -> Footer = { EmptyView() }
  ) {
    self.title = title.map { Text($0) }
    self.description = description.map { Text($0) }
    self.scrollable = scrollable
    self.padded = padded
    self.content = content()
    self.leading = leading()
    self.toolbar = toolbar()
    self.actions = actions()
    self.footer = footer()
  }

  public var body: some View {
    VStack(spacing: 0) {
      if hasBar {
        bar
        CfHairline()
      }
      if scrollable {
        ScrollView { area }
      } else {
        area.frame(maxHeight: .infinity, alignment: .topLeading)
      }
      if Footer.self != EmptyView.self {
        CfPanelFooter { footer.environment(\.cfHidesLabels, true) }
      }
    }
    .background(.cf(\.surface))
    .cfArea(title)
  }

  private var area: some View {
    content
      .frame(maxWidth: .infinity, alignment: .topLeading)
      .padding(padded ? metrics.space3 : 0)
  }

  private var hasBar: Bool {
    title != nil || Toolbar.self != EmptyView.self || Actions.self != EmptyView.self
      || Leading.self != EmptyView.self
  }

  private var bar: some View {
    HStack(spacing: metrics.space2) {
      leading
      if let title {
        VStack(alignment: .leading, spacing: 0) {
          title
            .cfFont(description == nil ? \.fontSm : \.fontMd, weight: .semibold)
            .foregroundStyle(.cf(\.textStrong))
            .accessibilityAddTraits(.isHeader)
          description?.cfFont(\.fontXs).foregroundStyle(.cf(\.textMuted))
        }
        .lineLimit(1)
        .padding(.horizontal, metrics.space1)
        .layoutPriority(-1)
      }
      // The label of a field is only for assistive apps.
      toolbar.environment(\.cfHidesLabels, true)
      if Toolbar.self == EmptyView.self { Spacer(minLength: 0) }
      HStack(spacing: metrics.space1) { actions }
    }
    .padding(metrics.space2)
    .frame(minHeight: metrics.controlHeightSm + 2 * metrics.space2)
  }
}

extension View {
  /// A group with a name for assistive apps. Without a name, a group only adds a step.
  @ViewBuilder func cfArea(_ label: Text?) -> some View {
    if let label {
      accessibilityElement(children: .contain).accessibilityLabel(label)
    } else {
      self
    }
  }
}

extension View {
  /// One element that VoiceOver reads as a text. The Mac says nothing about an element without a role, and the audit
  /// of iOS would look for a visible text with the same label.
  func cfTextElement() -> some View {
    accessibilityElement(children: .ignore)
      .accessibilityAddTraits(CfPlatform.hasPointer ? .isStaticText : [])
  }
}

/// The line between two parts of a window.
struct CfHairline: View {
  var vertical = false

  var body: some View {
    Rectangle().fill(.cf(\.border)).frame(width: vertical ? 1 : nil, height: vertical ? nil : 1)
  }
}

/// A bar has its own line and padding, all other content gets them here.
private struct CfPanelFooter<Content: View>: View {
  @ViewBuilder let content: Content

  @Environment(\.cfMetrics) private var metrics
  @State private var hasBar = false

  var body: some View {
    VStack(spacing: 0) {
      if !hasBar { CfHairline() }
      content.padding(hasBar ? 0 : metrics.space2)
    }
    .onPreferenceChange(CfIsBar.self) { hasBar = $0 }
  }
}

private struct CfIsBar: PreferenceKey {
  static let defaultValue = false

  static func reduce(value: inout Bool, nextValue: () -> Bool) { value = value || nextValue() }
}

/// Short facts in one line, such as the number of items. Items that do not fit are not visible, so put the important
/// ones first. With the accessibility text sizes, the items take more lines.
public struct CfStatusBar<Content: View, End: View>: View {
  let label: LocalizedStringResource?
  let content: Content
  let end: End

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.dynamicTypeSize) private var textSize

  /// - Parameter label: The name of the bar for assistive apps.
  public init(
    _ label: LocalizedStringResource? = nil, @ViewBuilder content: () -> Content,
    @ViewBuilder end: () -> End = { EmptyView() }
  ) {
    self.label = label
    self.content = content()
    self.end = end()
  }

  public var body: some View {
    VStack(spacing: 0) {
      CfHairline()
      let isLarge = textSize.isAccessibilitySize
      let bar =
        isLarge
        ? AnyLayout(VStackLayout(alignment: .leading, spacing: 0))
        : AnyLayout(HStackLayout(spacing: metrics.space4))
      let row =
        isLarge
        ? AnyLayout(InlineLayout(gap: metrics.space4, lineGap: 0, align: .baseline, justify: .start))
        : AnyLayout(CfFittingRow(gap: metrics.space4))
      bar {
        row { content }.frame(maxWidth: .infinity, alignment: .leading)
        row { end }.layoutPriority(1)
      }
      .cfFont(\.fontXs)
      .monospacedDigit()
      .foregroundStyle(.cf(\.textMuted))
      .lineLimit(1)
      .padding(.horizontal, metrics.space3)
      .frame(minHeight: metrics.rowHeightSm)
    }
    .background(.cf(\.surface))
    .accessibilityElement(children: .contain)
    .accessibilityLabel(label.map { Text($0) } ?? Text("Status", bundle: .module))
    .preference(key: CfIsBar.self, value: true)
  }
}

/// One row. It hides the views that do not fit.
private struct CfFittingRow: Layout {
  let gap: Double

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
    let width = sizes.map(\.width).reduce(0, +) + gap * Double(max(0, sizes.count - 1))
    return CGSize(width: min(width, proposal.width ?? width), height: sizes.map(\.height).max() ?? 0)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    var x = bounds.minX
    for (index, view) in subviews.enumerated() {
      let ideal = view.sizeThatFits(.unspecified)
      let free = bounds.maxX - x
      // Half a point covers the rounding of the parent. The first item can shorten its text.
      let fits = ideal.width <= free + 0.5 || index == 0
      view.place(
        at: CGPoint(x: fits ? x : -100_000, y: bounds.midY), anchor: .leading,
        proposal: ProposedViewSize(width: min(ideal.width, max(free, 0)), height: ideal.height))
      x = fits ? x + ideal.width + gap : .infinity
    }
  }
}

/// The actions of a long page. Keep it visible while the page scrolls:
///
/// ```swift
/// ScrollView { fields }.safeAreaInset(edge: .bottom, spacing: 0) {
///   CfActionBar { Text("Not saved") } actions: { Button("Save") {} }
/// }
/// ```
public struct CfActionBar<Content: View, Actions: View>: View {
  let content: Content
  let actions: Actions

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - actions: The most important button is the last one.
  ///   - content: A short state before the buttons.
  public init(@ViewBuilder content: () -> Content = { EmptyView() }, @ViewBuilder actions: () -> Actions) {
    self.content = content()
    self.actions = actions()
  }

  public var body: some View {
    VStack(spacing: 0) {
      CfHairline()
      // On a narrow screen the buttons are below the text.
      ViewThatFits(in: .horizontal) {
        HStack(spacing: metrics.space3) {
          content
          Spacer(minLength: 0)
          // The buttons take their space before the text.
          HStack(spacing: metrics.space2) { actions }.layoutPriority(1)
        }
        VStack(alignment: .leading, spacing: metrics.space3) {
          content
          CfInline(gap: .sm, justify: .end) { actions }
        }
      }
      .cfFont(\.fontSm)
      .foregroundStyle(.cf(\.textMuted))
      .monospacedDigit()
      .padding(.vertical, metrics.space3)
    }
    .background(.cf(\.canvas))
  }
}
