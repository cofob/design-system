import SwiftUI

/// The width of a field in a wide `CfFieldList`.
public enum CfFieldListColumn: Sendable, Hashable {
  /// A share of the free width.
  case flexible(Double)
  /// The width of the content, such as a checkbox.
  case auto
}

/// The texts of a `CfFieldList`. `nil` is the default text.
public struct CfFieldListLabels: Sendable {
  var add: LocalizedStringResource?
  var item: (@Sendable (Int) -> LocalizedStringResource)?
  var remove: (@Sendable (String) -> LocalizedStringResource)?
  var removed: (@Sendable (String) -> LocalizedStringResource)?

  /// - Parameters:
  ///   - item: The name of a row from its position. The first position is 1.
  ///   - remove: The name of the remove button from the name of its row.
  ///   - removed: The announcement for assistive apps after a row was removed.
  public init(
    add: LocalizedStringResource? = nil, item: (@Sendable (Int) -> LocalizedStringResource)? = nil,
    remove: (@Sendable (String) -> LocalizedStringResource)? = nil,
    removed: (@Sendable (String) -> LocalizedStringResource)? = nil
  ) {
    self.add = add
    self.item = item
    self.remove = remove
    self.removed = removed
  }
}

/// Rows of fields that a person adds and removes.
///
/// In a wide list the fields of a row are next to each other, and only the first row shows their labels.
public struct CfFieldList<Item: Identifiable, Row: View>: View where Item.ID: Sendable {
  let label: LocalizedStringResource
  @Binding var items: [Item]
  let columns: [CfFieldListColumn]
  let max: Int
  let description: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let labelHidden: Bool
  let labels: CfFieldListLabels
  let create: () -> Item
  let row: (Binding<Item>) -> Row

  @Environment(\.cfMetrics) private var metrics
  @FocusState private var focus: Focus?
  @State private var nextFocus: Focus?
  @State private var isWide = false

  private enum Focus: Hashable {
    case fields(Item.ID)
    case remove(Item.ID)
    case add
  }

  /// - Parameters:
  ///   - columns: The widths of the fields in a wide list. A field without a column has the share 1.
  ///   - max: The add button is off if the list has this number of rows.
  ///   - create: Creates an empty row with a new ID.
  ///   - row: The fields of one row.
  public init(
    _ label: LocalizedStringResource, items: Binding<[Item]>, columns: [CfFieldListColumn] = [],
    max: Int = .max, description: LocalizedStringResource? = nil, error: LocalizedStringResource? = nil,
    labelHidden: Bool = false, labels: CfFieldListLabels = CfFieldListLabels(),
    create: @escaping () -> Item, @ViewBuilder row: @escaping (Binding<Item>) -> Row
  ) {
    self.label = label
    _items = items
    self.columns = columns
    self.max = max
    self.description = description
    _error = CfFieldError(error)
    self.labelHidden = labelHidden
    self.labels = labels
    self.create = create
    self.row = row
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: metrics.space3) {
      if !labelHidden || description != nil || error != nil {
        VStack(alignment: .leading, spacing: metrics.space2) {
          CfLegend(label: labelHidden ? nil : label, description: description, error: error)
        }
      }
      if !items.isEmpty { rows }
      Button(action: add) {
        labels.add.map { Text($0) } ?? Text("Add", bundle: .module)
      }
      .buttonStyle(.cf(.secondary, size: .sm))
      .disabled(items.count >= max)
      .focused($focus, equals: .add)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .onGeometryChange(for: Bool.self) {
      $0.size.width >= 576
    } action: {
      isWide = $0
    }
    .task(id: nextFocus) { await moveFocus() }
    .environment(\.cfFormError, nil)
    .environment(\.cfFieldColumns, nil)
    .layoutValue(key: CfFillsColumns.self, value: true)
    .cfGroupAccessibility(label)
    .cfAnnounces(error)
  }

  private var rows: some View {
    VStack(alignment: .leading, spacing: isWide ? metrics.space2 : metrics.space4) {
      ForEach($items) { $item in
        let isFirst = items.first?.id == item.id
        let name = name(of: item)
        if !isFirst && !isWide { Divider().cfSeparator() }
        HStack(alignment: .cfControl, spacing: metrics.space2) {
          FieldListRowLayout(
            columns: isWide ? columns : nil, gap: metrics.space3
          ) { row($item) }
          .environment(\.cfHidesLabels, isWide && !isFirst)
          .focused($focus, equals: .fields(item.id))
          Button {
            remove(item, name: name)
          } label: {
            Label {
              labels.remove.map { Text($0(name)) } ?? Text("Remove \(name)", bundle: .module)
            } icon: {
              Image(systemName: "xmark")
            }
          }
          .buttonStyle(.cfIcon(.ghost, tone: .neutral))
          .focused($focus, equals: .remove(item.id))
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: name))
      }
    }
  }

  private func name(of item: Item) -> String {
    let position = (items.firstIndex { $0.id == item.id } ?? 0) + 1
    return labels.item.map { String(localized: $0(position)) }
      ?? String(localized: "Row \(position)", bundle: .module)
  }

  private func add() {
    let item = create()
    items.append(item)
    nextFocus = .fields(item.id)
  }

  private func remove(_ item: Item, name: String) {
    guard let index = items.firstIndex(where: { $0.id == item.id }) else { return }
    items.remove(at: index)
    nextFocus = items.isEmpty ? .add : .remove(items[min(index, items.count - 1)].id)
    let message =
      labels.removed.map { String(localized: $0(name)) }
      ?? String(localized: "Removed \(name)", bundle: .module)
    AccessibilityNotification.Announcement(message).post()
  }

  /// SwiftUI ignores the focus of a new row until the row is in the window.
  private func moveFocus() async {
    for _ in 0..<10 {
      guard let nextFocus, focus != nextFocus else { break }
      focus = nextFocus
      guard (try? await Task.sleep(for: .milliseconds(20))) != nil else { return }
    }
    nextFocus = nil
  }
}

/// The fields of a row in columns with their controls on one line, or below each other without columns.
private struct FieldListRowLayout: Layout {
  let columns: [CfFieldListColumn]?
  let gap: Double

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let row = row(subviews, width: proposal.width)
    return CGSize(
      width: row.map { $0.frame.maxX }.max() ?? 0, height: row.map { $0.frame.maxY }.max() ?? 0)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    for (view, item) in zip(subviews, row(subviews, width: bounds.width)) {
      view.place(
        at: CGPoint(x: bounds.minX + item.frame.minX, y: bounds.minY + item.frame.minY),
        proposal: item.proposal)
    }
  }

  /// The remove button is on the line of the controls, or of the first control.
  func explicitAlignment(
    of guide: VerticalAlignment, in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews,
    cache: inout ()
  ) -> CGFloat? {
    guard guide == .cfControl, let view = subviews.first,
      let item = row(subviews, width: bounds.width).first
    else { return nil }
    return bounds.minY + item.frame.minY + view.dimensions(in: item.proposal)[.cfControl]
  }

  private func row(_ subviews: Subviews, width: CGFloat?) -> [(frame: CGRect, proposal: ProposedViewSize)] {
    guard let columns, let width, width.isFinite else {
      var y = 0.0
      return subviews.map { view in
        let proposal = ProposedViewSize(width: width, height: nil)
        let frame = CGRect(origin: CGPoint(x: 0, y: y), size: view.sizeThatFits(proposal))
        y = frame.maxY + gap
        return (frame, proposal)
      }
    }
    let column = { $0 < columns.count ? columns[$0] : .flexible(1) }
    var free = width - gap * Double(subviews.count - 1)
    var shares = 0.0
    for (index, view) in subviews.enumerated() {
      switch column(index) {
      case .auto: free -= view.sizeThatFits(.unspecified).width
      case .flexible(let share): shares += share
      }
    }
    let proposals = subviews.enumerated().map { index, view in
      switch column(index) {
      case .auto: ProposedViewSize(width: view.sizeThatFits(.unspecified).width, height: nil)
      case .flexible(let share):
        ProposedViewSize(width: Swift.max(0, free) * share / Swift.max(shares, 1e-6), height: nil)
      }
    }
    let ascents = zip(subviews, proposals).map { $0.dimensions(in: $1)[.cfControl] }
    let ascent = ascents.max() ?? 0
    var x = 0.0
    return zip(subviews, proposals).enumerated().map { index, item in
      let size = item.0.sizeThatFits(item.1)
      let frame = CGRect(origin: CGPoint(x: x, y: ascent - ascents[index]), size: size)
      x += (item.1.width ?? size.width) + gap
      return (frame, item.1)
    }
  }
}
