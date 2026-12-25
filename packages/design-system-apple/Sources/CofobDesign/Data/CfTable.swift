import SwiftUI

/// Views for a stock `Table`, which sorts, selects, and scrolls:
///
/// ```swift
/// Table(files, selection: $selection, sortOrder: $order) {
///   TableColumn("Name", value: \.name) { file in
///     CfTableTitle(file.name) { LabeledContent("Size", value: file.sizeText) }
///   }
///   TableColumn("Size", value: \.size) { Text($0.sizeText).monospacedDigit() }.alignment(.trailing)
/// }
/// .cfTable("Files", rows: files.count)
/// ```
///
/// A click on the header of a column with a `value` sorts the rows. An iPhone shows only the first column, so
/// `CfTableTitle` shows the other values there, and `CfTableSortMenu` sorts. An iPad does the same with the accessibility
/// text sizes, because a cell cuts a long text.
extension View {
  /// Gives a stock `Table` the look of the design system.
  ///
  /// - Parameters:
  ///   - label: The name of the table for assistive apps.
  ///   - striped: A different background for each second row. An iPhone has lines instead.
  ///   - rows: The number of rows. The table shows all of them without scrolling, so use it only for a short table
  ///     on a page. On the Mac, all rows get the height of the highest `CfTableTitle`. Without a number, the table
  ///     fills its space and makes only the visible rows.
  ///   - bordered: A border around the table. Turn it off in a `CfPanel`.
  public func cfTable(
    _ label: LocalizedStringResource, striped: Bool = true, rows: Int? = nil, bordered: Bool = true
  ) -> some View {
    modifier(
      CfTableStyle(label: label, isStriped: striped, rows: rows, isBordered: bordered))
  }

  /// Shows gray bars in place of the text. Give the table some rows with example text while it loads.
  ///
  /// - Parameter label: The text for assistive apps, for example "Loading invoices".
  public func cfTableSkeleton(_ isLoading: Bool, label: LocalizedStringResource? = nil) -> some View {
    modifier(CfTableSkeleton(isLoading: isLoading, label: label))
  }

  /// Shows a text or an empty state in place of the rows.
  public func cfTableEmpty(_ isEmpty: Bool, @ViewBuilder content: () -> some View) -> some View {
    modifier(CfTableEmpty(isEmpty: isEmpty, message: content()))
  }
}

private struct CfTableStyle: ViewModifier {
  let label: LocalizedStringResource
  let isStriped: Bool
  let rows: Int?
  let isBordered: Bool

  @Environment(\.cfMetrics) private var metrics
  /// From the scroll view of an iPhone. The one of the Mac does not report its size.
  @State private var contentHeight: Double?
  @State private var titleHeight = 0.0

  private var height: CGFloat? {
    guard let rows else { return nil }
    let rowHeight = max(titleHeight + CfTableMetrics.rowPadding, minRowHeight)
    return contentHeight ?? CfTableMetrics.header + Double(rows) * rowHeight
  }

  private var minRowHeight: Double { max(metrics.rowHeightMd, metrics.targetSize) }

  func body(content: Content) -> some View {
    content
      .environment(\.cfTitleHeight, rows == nil ? nil : $titleHeight)
      .tableStyle(.inset)
      .cfFocusOnClick()
      .cfTableStripes(isStriped)
      .scrollContentBackground(.hidden)
      .scrollBounceBehavior(.basedOnSize)
      // Bars that are always visible take space, also when nothing scrolls.
      .scrollIndicators(rows == nil ? .automatic : .never, axes: .vertical)
      .environment(\.defaultMinListRowHeight, minRowHeight)
      .cfFont(\.fontSm)
      .foregroundStyle(.cfRow(\.text))
      .cfNarrowTable()
      .onScrollGeometryChange(for: Double.self) {
        $0.contentSize.height + $0.contentInsets.top + $0.contentInsets.bottom
      } action: { _, new in
        // A table without a height yet has no content.
        if rows != nil, new > 0 { contentHeight = new }
      }
      .frame(height: height)
      .background(.cf(\.surface))
      .clipShape(.rect(cornerRadius: isBordered ? metrics.radiusLg : 0))
      .overlay {
        if isBordered {
          RoundedRectangle(cornerRadius: metrics.radiusLg).strokeBorder(.cf(\.border)).allowsHitTesting(false)
        }
      }
      .accessibilityLabel(Text(label))
  }
}

extension EnvironmentValues {
  /// The height of the highest title in the table.
  @Entry fileprivate var cfTitleHeight: Binding<Double>?
}

/// Sizes of the stock table of the Mac.
private enum CfTableMetrics {
  static let header = 42.0
  static let rowPadding = 8.0
}

extension View {
  @ViewBuilder fileprivate func cfTableStripes(_ isOn: Bool) -> some View {
    #if os(macOS)
      alternatingRowBackgrounds(isOn ? .enabled : .disabled)
    #else
      self
    #endif
  }
}

private struct CfTableSkeleton: ViewModifier {
  let isLoading: Bool
  let label: LocalizedStringResource?

  func body(content: Content) -> some View {
    content
      .redacted(reason: isLoading ? .placeholder : [])
      .allowsHitTesting(!isLoading)
      .accessibilityHidden(isLoading)
      .overlay {
        if isLoading {
          Color.clear
            .cfTextElement()
            .accessibilityLabel(label.map { Text($0) } ?? Text("Loading", bundle: .module))
        }
      }
  }
}

private struct CfTableEmpty<Message: View>: ViewModifier {
  let isEmpty: Bool
  let message: Message

  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    content.overlay {
      if isEmpty {
        message
          .cfFont(\.fontSm)
          .foregroundStyle(.cf(\.textMuted))
          .multilineTextAlignment(.center)
          .padding(metrics.space4)
          .frame(maxWidth: .infinity, maxHeight: .infinity)
          // Hides the lines and the stripes, but not the header and the border.
          .background(.cf(\.surface))
          .padding(.top, CfTableMetrics.header - 10)
          .padding([.horizontal, .bottom], metrics.radiusLg)
      }
    }
  }
}

/// The first cell of a row. On an iPhone, where a `Table` has one column, it also shows the values of the other columns.
public struct CfTableTitle<Title: View, Details: View>: View {
  let title: Title
  let description: Text?
  let details: Details

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfTitleHeight) private var titleHeight
  #if os(iOS)
    @Environment(\.horizontalSizeClass) private var width
  #endif

  /// - Parameters:
  ///   - description: Always visible below the title.
  ///   - details: `LabeledContent` for each other column.
  public init(
    _ title: Title, description: Text? = nil, @ViewBuilder details: () -> Details = { EmptyView() }
  ) {
    self.title = title
    self.description = description
    self.details = details()
  }

  public init(
    _ title: some StringProtocol, description: Text? = nil,
    @ViewBuilder details: () -> Details = { EmptyView() }
  ) where Title == Text {
    self.init(Text(title), description: description, details: details)
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: metrics.space0_5) {
      title.fontWeight(.semibold).foregroundStyle(.cfRow(\.textStrong))
      description.foregroundStyle(.cfRow(\.textMuted))
      #if os(iOS)
        if width == .compact {
          VStack(spacing: metrics.space0_5) { details }.foregroundStyle(.cfRow(\.textMuted))
        }
      #endif
    }
    .padding(.vertical, metrics.space1)
    .onGeometryChange(for: Double.self) {
      $0.size.height
    } action: {
      if let titleHeight { titleHeight.wrappedValue = max(titleHeight.wrappedValue, $0) }
    }
    #if os(iOS)
      // The tint of the table is the color of the selected row.
      .tint(CfColor(token: \.accent))
    #endif
  }
}

/// The checkbox at the start of a row. The rows that it selects are the `selection` of the `Table`, so a click on the
/// row works too.
public struct CfTableCheckbox<ID: Hashable, Title: View>: View {
  let label: LocalizedStringResource
  let isLabelVisible: Bool
  let ids: [ID]
  let title: Title
  @Binding var selection: Set<ID>

  @Environment(\.cfMetrics) private var metrics
  #if os(iOS)
    @Environment(\.horizontalSizeClass) private var width
  #endif

  /// - Parameter title: The `CfTableTitle` of the row. An iPhone shows it next to the checkbox, because a `Table` has
  ///   only its first column there. Give the column no width there.
  public init(
    _ label: LocalizedStringResource, id: ID, selection: Binding<Set<ID>>, @ViewBuilder title: () -> Title
  ) {
    self.label = label
    self.title = title()
    isLabelVisible = false
    ids = [id]
    _selection = selection
  }

  /// Selects all rows. A stock `Table` has only text in its header, so put this checkbox above the table.
  public init(_ label: LocalizedStringResource, all ids: [ID], selection: Binding<Set<ID>>)
  where Title == EmptyView {
    self.label = label
    title = EmptyView()
    isLabelVisible = true
    self.ids = ids
    _selection = selection
  }

  public var body: some View {
    #if os(iOS)
      if width == .compact, !isLabelVisible {
        HStack(spacing: metrics.space2) {
          checkbox
          title
            .frame(maxWidth: .infinity, alignment: .leading)
            .contentShape(.rect)
            .onTapGesture { for id in ids { source(id).wrappedValue.toggle() } }
        }
      } else {
        checkbox
      }
    #else
      checkbox
    #endif
  }

  private var checkbox: some View {
    Toggle(sources: ids.map(source), isOn: \.self) { Text(label) }
      .toggleStyle(.cfCheckbox())
      .labelsVisibility(isLabelVisible ? .visible : .hidden)
      // A stock check box of the Mac has no name without its label.
      .accessibilityLabel(Text(label))
  }

  private func source(_ id: ID) -> Binding<Bool> {
    Binding {
      selection.contains(id)
    } set: {
      if $0 { selection.insert(id) } else { selection.remove(id) }
    }
  }
}

/// The sort order for an iPhone, where a `Table` has no header.
///
/// ```swift
/// CfTableSortMenu(selection: $order) {
///   Text("Name").tag([KeyPathComparator(\File.name)])
///   Text("Size").tag([KeyPathComparator(\File.size)])
/// }
/// ```
public struct CfTableSortMenu<Value: Hashable, Options: View>: View {
  @Binding var selection: Value
  let options: Options

  public init(selection: Binding<Value>, @ViewBuilder options: () -> Options) {
    _selection = selection
    self.options = options()
  }

  public var body: some View {
    Picker(selection: $selection) {
      options
    } label: {
      Label {
        Text("Sort", bundle: .module)
      } icon: {
        Image(systemName: "arrow.up.arrow.down")
      }
    }
    .pickerStyle(.menu)
    .tint(CfColor(token: \.accent))
    .cfTarget()
  }
}
