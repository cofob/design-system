import SwiftUI
import UniformTypeIdentifiers

/// Columns with cards:
///
/// ```swift
/// CfBoard(columns, label: \.name, onMove: { columns = cfMoveBoardItems(columns, $0) }) { task in
///   Text(task.name)
/// }
/// ```
///
/// A person moves a card with a drag, with the menu of the card, with Option and the arrow keys, or with the actions of
/// assistive apps. In a narrow space the columns are below each other.
public struct CfBoard<Item: Identifiable, Content: View>: View {
  let columns: [CfBoardColumn<Item>]
  let label: KeyPath<Item, String>
  let emptyLabel: LocalizedStringResource?
  let headingLevel: AccessibilityHeadingLevel
  let labels: CfBoardLabels
  let onOpen: ((Item) -> Void)?
  let onMove: ((CfBoardMove<Item.ID>) -> Void)?
  let content: (Item) -> Content

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.layoutDirection) private var direction
  @State private var width: Double?
  @State private var target: CfBoardMove<Item.ID>?
  @State private var board = CfBoardDrag.Board()
  @State private var frames: [Item.ID: CGRect] = [:]
  @FocusState private var focus: Item.ID?
  /// The card that takes the focus in its new column, where it is a new view.
  @State private var refocus: Item.ID?

  /// - Parameters:
  ///   - label: The name of a card.
  ///   - emptyLabel: The text of a column without cards.
  ///   - onOpen: Opens a card. Its name is then above the content.
  ///   - onMove: Change the columns in it, for example with `cfMoveBoardItems`. Without it the cards stay in place.
  public init(
    _ columns: [CfBoardColumn<Item>], label: KeyPath<Item, String>,
    emptyLabel: LocalizedStringResource? = nil, headingLevel: AccessibilityHeadingLevel = .h2,
    labels: CfBoardLabels = CfBoardLabels(), onOpen: ((Item) -> Void)? = nil,
    onMove: ((CfBoardMove<Item.ID>) -> Void)? = nil, @ViewBuilder content: @escaping (Item) -> Content
  ) {
    self.columns = columns
    self.label = label
    self.emptyLabel = emptyLabel
    self.headingLevel = headingLevel
    self.labels = labels
    self.onOpen = onOpen
    self.onMove = onMove
    self.content = content
  }

  public var body: some View {
    let gap = metrics.space4
    let needed = Double(columns.count) * (208 + gap) - gap
    Group {
      if let width, width >= 640, needed > width {
        ScrollView(.horizontal) { row.frame(width: needed) }
      } else {
        row
      }
    }
    .onGeometryChange(for: Double.self) {
      $0.size.width
    } action: {
      width = $0
    }
  }

  private var row: some View {
    CfBoardLayout(gap: metrics.space4) {
      ForEach(columns) { column in self.column(column) }
    }
  }

  // MARK: Column

  private func column(_ column: CfBoardColumn<Item>) -> some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusXl)
    let target = self.target?.column == column.id ? self.target : nil
    return VStack(alignment: .leading, spacing: metrics.space3) {
      HStack(spacing: metrics.space2) {
        Text(verbatim: column.label).cfHeading(headingLevel, size: .sm)
          .frame(maxWidth: .infinity, alignment: .leading)
        Text(column.items.count, format: .number).cfFont(\.fontSm).foregroundStyle(.cf(\.textMuted))
      }
      .padding(.horizontal, metrics.space1)
      VStack(spacing: metrics.space2) {
        ForEach(column.items) { item in
          card(item)
            .overlay(alignment: .top) {
              if let target, target.before == item.id { line.offset(y: -metrics.space2 / 2 - 1) }
            }
            .overlay(alignment: .bottom) {
              if let target, target.before == nil, item.id == column.items.last?.id {
                line.offset(y: metrics.space2 / 2 + 1)
              }
            }
        }
      }
      if column.items.isEmpty, let emptyLabel {
        Text(emptyLabel).cfFont(\.fontSm).foregroundStyle(.cf(\.textMuted)).padding(metrics.space1)
      }
    }
    .padding(metrics.space3)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .background(.cf(\.surface), in: shape)
    .overlay {
      if target != nil, column.items.isEmpty { shape.strokeBorder(.cf(\.focus), lineWidth: 2) }
    }
    .contentShape(shape)
    .onDrop(
      of: [CfBoardDrag.type],
      delegate: CfBoardDrop(board: board, isEnabled: onMove != nil) { id, point in
        self.target = point.flatMap { move(id, to: column, at: $0) }
      } drop: {
        move(self.target)
        self.target = nil
      }
    )
    .coordinateSpace(.named(column.id))
    .cfArea(Text(verbatim: column.label))
  }

  /// The place in the column for a card at this height.
  private func move(_ id: AnyHashable, to column: CfBoardColumn<Item>, at point: CGPoint) -> CfBoardMove<
    Item.ID
  >? {
    guard let id = id.base as? Item.ID else { return nil }
    let before = column.items.firstIndex { point.y < (frames[$0.id]?.midY ?? 0) } ?? column.items.count
    // The places above and below the card itself do not change anything.
    if let index = column.items.firstIndex(where: { $0.id == id }), before == index || before == index + 1 {
      return nil
    }
    return CfBoardMove(
      id: id, column: column.id, before: before < column.items.count ? column.items[before].id : nil)
  }

  private var line: some View { Rectangle().fill(.cf(\.focus)).frame(height: 2) }

  // MARK: Card

  @ViewBuilder private func card(_ item: Item) -> some View {
    let place = columns.first { $0.items.contains { $0.id == item.id } }?.id ?? ""
    let face = CfBoardCard(isFocused: focus == item.id, isLink: onOpen != nil) {
      HStack(alignment: .top, spacing: metrics.space1) {
        VStack(alignment: .leading, spacing: metrics.space1) {
          if onOpen != nil {
            Text(verbatim: item[keyPath: label]).fontWeight(.medium).foregroundStyle(.cf(\.textStrong))
          }
          content(item)
        }
        // One line of text is in the middle of the higher button of a touch device.
        .frame(
          maxWidth: .infinity, minHeight: onMove == nil || CfPlatform.hasPointer ? 0 : metrics.targetSize,
          alignment: .leading
        )
        .modifier(CfBoardLink(action: onOpen.map { open in { open(item) } }))
        if onMove != nil { menu(item) }
      }
    }
    .onGeometryChange(for: CGRect.self) {
      $0.frame(in: .named(place))
    } action: {
      frames[item.id] = $0
    }
    .gesture(TapGesture().onEnded { onOpen?(item) }, isEnabled: onOpen != nil)
    .focusable(onOpen != nil || onMove != nil)
    .focused($focus, equals: item.id)
    .focusEffectDisabled()
    .onKeyPress(phases: [.down, .repeat]) { press($0, item) }
    .onAppear {
      guard refocus == item.id else { return }
      refocus = nil
      // SwiftUI first takes the focus away from the old view.
      Task { focus = item.id }
    }
    .accessibilityElement(children: .contain)
    .accessibilityLabel(Text(verbatim: item[keyPath: label]))
    if onMove != nil {
      face.onDrag {
        CfBoardDrag.current = (ObjectIdentifier(board), item.id)
        return CfBoardDrag.provider()
      }
    } else {
      face
    }
  }

  private func menu(_ item: Item) -> some View {
    Menu {
      ForEach(moves(of: item), id: \.label) { entry in
        Button {
          move(entry.move)
        } label: {
          Text(verbatim: entry.label)
        }
      }
    } label: {
      Label {
        Text(verbatim: labels.move(item[keyPath: label]))
      } icon: {
        Image(systemName: "line.3.horizontal")
      }
    }
    .menuStyle(.cfIcon(.ghost, size: .xs, tone: .neutral))
    .accessibilityActions {
      ForEach(moves(of: item), id: \.label) { entry in
        Button {
          move(entry.move)
        } label: {
          Text(verbatim: entry.label)
        }
      }
    }
  }

  private func moves(of item: Item) -> [(label: String, move: CfBoardMove<Item.ID>)] {
    let others = columns.filter { !$0.items.contains { $0.id == item.id } }
    return [
      columns.move(item.id, .up).map { (labels.up, $0) },
      columns.move(item.id, .down).map { (labels.down, $0) },
    ].compactMap(\.self) + others.map { (labels.to($0.label), $0.start(for: item.id)) }
  }

  private func move(_ move: CfBoardMove<Item.ID>?) {
    guard let move, let onMove, let item = columns.lazy.flatMap(\.items).first(where: { $0.id == move.id }),
      let column = cfMoveBoardItems(columns, move).first(where: { $0.id == move.column }),
      let position = column.items.firstIndex(where: { $0.id == move.id })
    else { return }
    let isNew = !columns.contains { $0.id == move.column && $0.items.contains { $0.id == move.id } }
    refocus = focus == move.id && isNew ? move.id : nil
    onMove(move)
    AccessibilityNotification.Announcement(
      labels.moved(item[keyPath: label], column.label, position + 1, column.items.count)
    ).post()
  }

  private func press(_ press: KeyPress, _ item: Item) -> KeyPress.Result {
    if press.modifiers.contains(.option), onMove != nil {
      let isRightToLeft = direction == .rightToLeft
      let way: CfBoardDirection
      switch press.key {
      case .upArrow: way = .up
      case .downArrow: way = .down
      case .leftArrow: way = isRightToLeft ? .next : .previous
      case .rightArrow: way = isRightToLeft ? .previous : .next
      default: return .ignored
      }
      move(columns.move(item.id, way))
      return .handled
    }
    guard press.key == .return, press.phase == .down, let onOpen else { return .ignored }
    onOpen(item)
    return .handled
  }
}

/// The columns next to each other, or below each other in a narrow space.
private struct CfBoardLayout: Layout {
  let gap: Double

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let width = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? 640
    let heights = heights(width: width, subviews)
    let gaps = gap * Double(max(0, subviews.count - 1))
    return CGSize(
      width: width, height: isRow(width) ? heights.max() ?? 0 : heights.reduce(0, +) + gaps)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    let column = column(bounds.width, subviews.count)
    var point = bounds.origin
    for (view, height) in zip(subviews, heights(width: bounds.width, subviews)) {
      let isRow = isRow(bounds.width)
      view.place(at: point, proposal: ProposedViewSize(width: column, height: isRow ? bounds.height : height))
      if isRow { point.x += column + gap } else { point.y += height + gap }
    }
  }

  private func isRow(_ width: Double) -> Bool { width >= 640 }

  private func column(_ width: Double, _ count: Int) -> Double {
    isRow(width) && count > 0 ? (width - gap * Double(count - 1)) / Double(count) : width
  }

  private func heights(width: Double, _ subviews: Subviews) -> [Double] {
    let size = ProposedViewSize(width: column(width, subviews.count), height: nil)
    return subviews.map { $0.sizeThatFits(size).height }
  }
}

private struct CfBoardCard<Content: View>: View {
  let isFocused: Bool
  let isLink: Bool
  @ViewBuilder let content: Content

  @Environment(\.cfMetrics) private var metrics
  @State private var isHovered = false

  var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusLg)
    content
      .padding(metrics.space3)
      .background { shape.fill(.cf(\.surfaceRaised)).cfShadow(.xs) }
      .overlay { shape.strokeBorder(.cf(isHovered && isLink ? \.borderStrong : \.border)) }
      .contentShape(shape)
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusLg)
      .onHover { isHovered = $0 }
  }
}

/// The text of a card that opens. Only assistive apps use it, because the whole card takes a press.
private struct CfBoardLink: ViewModifier {
  let action: (() -> Void)?

  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    if let action {
      content
        .contentShape(.accessibility, Rectangle().inset(by: -metrics.space3))
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isLink)
        .accessibilityAction(.default, action)
    } else {
      content
    }
  }
}

// MARK: Drag

/// The card that a person drags. It is only for the board that it comes from.
@MainActor private enum CfBoardDrag {
  final class Board {}

  static let type = UTType.data
  static var current: (board: ObjectIdentifier, id: AnyHashable)?

  /// Without data for other apps.
  static func provider() -> NSItemProvider {
    let provider = NSItemProvider()
    provider.registerDataRepresentation(forTypeIdentifier: type.identifier, visibility: .ownProcess) {
      $0(Data(), nil)
      return nil
    }
    return provider
  }
}

private struct CfBoardDrop: DropDelegate {
  let board: CfBoardDrag.Board
  let isEnabled: Bool
  /// A card is at a point of the column, or it left the column.
  let move: (AnyHashable, CGPoint?) -> Void
  let drop: () -> Void

  private var id: AnyHashable? {
    guard isEnabled, let current = CfBoardDrag.current, current.board == ObjectIdentifier(board) else {
      return nil
    }
    return current.id
  }

  func validateDrop(info: DropInfo) -> Bool { id != nil }

  func dropUpdated(info: DropInfo) -> DropProposal? {
    if let id { move(id, info.location) }
    return DropProposal(operation: .move)
  }

  func dropExited(info: DropInfo) {
    if let id { move(id, nil) }
  }

  func performDrop(info: DropInfo) -> Bool {
    guard id != nil else { return false }
    drop()
    CfBoardDrag.current = nil
    return true
  }
}
