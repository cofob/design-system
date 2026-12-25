import CoreTransferable
import SwiftUI

/// Nested items, such as files or the layers of a drawing. It scrolls itself and makes only the visible rows.
///
/// ```swift
/// CfTree("Files", files, selection: $selection, expanded: $expanded)
///   .onOpen { open($0) }
/// ```
///
/// Left and Right close and open an item, a letter goes to the next item with that letter, and Return or a double click
/// opens. With `onRename`, F2 changes the name. With `onMove`, a person drags the items or presses Option and an arrow
/// key. Not everyone can do that, so add a menu with `treeMove(_:_:)` too.
public struct CfTree<ID: Hashable & Sendable>: View {
  let label: LocalizedStringResource
  let items: [CfTreeItem<ID>]
  let single: Binding<ID?>?
  let multiple: Binding<Set<ID>>?
  let expansion: Binding<Set<ID>>?
  var open: ((ID) -> Void)?
  var rename: CfTreeRename<ID>?
  var move: ((CfTreeMove<ID>) -> Void)?
  var canMove: (CfTreeMove<ID>) -> Bool = { _ in true }
  var menu: ((Set<ID>) -> AnyView)?

  @State private var ownExpansion: Set<ID>
  @State private var drop: CfTreeMove<ID>?
  @State private var source = CfLocalDrag.Source()
  @FocusState private var focus: CfTreeFocus?
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.layoutDirection) private var layoutDirection

  /// - Parameter selection: Several items with Command, Shift, and Command-A.
  public init(
    _ label: LocalizedStringResource, _ items: [CfTreeItem<ID>], selection: Binding<Set<ID>>,
    expanded: Binding<Set<ID>>
  ) {
    self.init(label, items, single: nil, multiple: selection, expansion: expanded, open: [])
  }

  /// - Parameter open: The items that are open at first. The parents of the selected items are open too.
  public init(
    _ label: LocalizedStringResource, _ items: [CfTreeItem<ID>], selection: Binding<Set<ID>>,
    open: Set<ID> = []
  ) {
    let parents = selection.wrappedValue.flatMap { items.path(to: $0).dropLast().map(\.id) }
    self.init(label, items, single: nil, multiple: selection, expansion: nil, open: open.union(parents))
  }

  /// - Parameter selection: One item, for example the current page.
  public init(
    _ label: LocalizedStringResource, _ items: [CfTreeItem<ID>], selection: Binding<ID?>,
    expanded: Binding<Set<ID>>
  ) {
    self.init(label, items, single: selection, multiple: nil, expansion: expanded, open: [])
  }

  public init(
    _ label: LocalizedStringResource, _ items: [CfTreeItem<ID>], selection: Binding<ID?>, open: Set<ID> = []
  ) {
    let parents = selection.wrappedValue.map { items.path(to: $0).dropLast().map(\.id) } ?? []
    self.init(label, items, single: selection, multiple: nil, expansion: nil, open: open.union(parents))
  }

  private init(
    _ label: LocalizedStringResource, _ items: [CfTreeItem<ID>], single: Binding<ID?>?,
    multiple: Binding<Set<ID>>?, expansion: Binding<Set<ID>>?, open: Set<ID>
  ) {
    self.label = label
    self.items = items
    self.single = single
    self.multiple = multiple
    self.expansion = expansion
    _ownExpansion = State(initialValue: open)
  }

  /// Runs after Return or a double click. Without it, both open and close the item.
  public func onOpen(_ action: @escaping (ID) -> Void) -> CfTree { with { $0.open = action } }

  /// Turns on new names with F2. Return or a click outside saves the name, and Escape cancels.
  ///
  /// - Parameters:
  ///   - renaming: The item with the field. Set it for a Rename button or a menu.
  ///   - label: The name of the field for assistive apps.
  ///   - action: Runs only for a new name that is not empty.
  public func onRename(
    _ renaming: Binding<ID?>, label: LocalizedStringResource, action: @escaping (ID, String) -> Void
  ) -> CfTree {
    with { $0.rename = CfTreeRename(id: renaming, label: label, action: action) }
  }

  /// Turns on moving. Change the items in the action, for example with `moved(_:)`.
  ///
  /// - Parameter canMove: Returns false for a place that is not allowed. An item never moves into itself.
  public func onMove(
    canMove: @escaping (CfTreeMove<ID>) -> Bool = { _ in true }, action: @escaping (CfTreeMove<ID>) -> Void
  ) -> CfTree {
    with {
      $0.move = action
      $0.canMove = canMove
    }
  }

  /// The menu of the selected items or of the item below the pointer.
  public func itemMenu(@ViewBuilder _ menu: @escaping (Set<ID>) -> some View) -> CfTree {
    with { $0.menu = { AnyView(menu($0)) } }
  }

  private func with(_ change: (inout CfTree) -> Void) -> CfTree {
    var tree = self
    change(&tree)
    return tree
  }

  public var body: some View {
    ScrollViewReader { proxy in
      list
        .onChange(of: selection) { old, new in
          // A change from outside opens the parents and scrolls to the item.
          guard let id = new.subtracting(old).first else { return }
          let parents = items.path(to: id).dropLast().map(\.id)
          if !expanded.isSuperset(of: parents) { expanded.formUnion(parents) }
          proxy.scrollTo(id)
        }
    }
  }

  @ViewBuilder private var list: some View {
    if let single {
      List(selection: single) { rows }.modifier(chrome)
    } else {
      List(selection: multiple) { rows }.modifier(chrome)
    }
  }

  private var rows: some View {
    ForEach(visibleRows) { row in
      CfTreeRow(
        row: row, isExpanded: expanded.contains(row.id), rename: rename, dropPlace: dropPlace(row.id),
        toggle: { toggle(row.id) }, focus: $focus
      )
      .selectionDisabled(row.item.isDisabled)
      .modifier(
        CfTreeDrag(
          id: row.id, source: source, isEnabled: move != nil,
          update: { updateDrop(over: row, $0, height: $1) }, perform: performDrop)
      )
      .cfListRowBackground(isSelected: selection.contains(row.id))
      .listRowSeparator(.hidden)
    }
  }

  private var chrome: some ViewModifier {
    CfTreeChrome(
      label: label, focus: $focus, isRenaming: rename?.id.wrappedValue != nil, menu: menu,
      press: press, primaryAction: primaryAction, drag: startDrag)
  }

  // MARK: Rows

  private var visibleRows: [CfTreeVisibleRow<ID>] {
    var rows: [CfTreeVisibleRow<ID>] = []
    let expanded = expanded
    func add(_ items: [CfTreeItem<ID>], level: Int, parent: ID?) {
      for item in items {
        rows.append(CfTreeVisibleRow(item: item, level: level, parent: parent))
        if expanded.contains(item.id) { add(item.children, level: level + 1, parent: item.id) }
      }
    }
    add(items, level: 0, parent: nil)
    return rows
  }

  private var expanded: Set<ID> {
    get { expansion?.wrappedValue ?? ownExpansion }
    nonmutating set {
      if let expansion { expansion.wrappedValue = newValue } else { ownExpansion = newValue }
    }
  }

  private var selection: Set<ID> {
    get { multiple?.wrappedValue ?? Set([single?.wrappedValue].compactMap(\.self)) }
    nonmutating set {
      if let single { single.wrappedValue = newValue.first } else { multiple?.wrappedValue = newValue }
    }
  }

  private func toggle(_ id: ID) { expanded.formSymmetricDifference([id]) }

  // MARK: Keyboard

  private func primaryAction(_ ids: Set<ID>) {
    guard let id = items.topItems(ids).first, rename?.id.wrappedValue == nil else { return }
    if let open { open(id) } else if items.path(to: id).last?.children.isEmpty == false { toggle(id) }
  }

  private func press(_ press: KeyPress) -> KeyPress.Result {
    guard rename?.id.wrappedValue == nil, let id = items.topItems(selection).first else { return .ignored }
    let isRightToLeft = layoutDirection == .rightToLeft
    if press.modifiers.contains(.option), move != nil {
      let direction: CfTreeMove<ID>.Direction? =
        switch press.key {
        case .upArrow: .up
        case .downArrow: .down
        case .rightArrow: isRightToLeft ? .out : .inside
        case .leftArrow: isRightToLeft ? .inside : .out
        default: nil
        }
      guard let direction else { return .ignored }
      if let move = items.treeMove(selection, direction), isAllowed(move) { perform(move) }
      return .handled
    }
    switch press.key {
    case .rightArrow: return isRightToLeft ? close(id) : openChildren(id)
    case .leftArrow: return isRightToLeft ? openChildren(id) : close(id)
    case .cfF2:
      guard let rename else { return .ignored }
      rename.id.wrappedValue = id
      return .handled
    default: return .ignored
    }
  }

  /// Opens the item, or goes to its first child.
  private func openChildren(_ id: ID) -> KeyPress.Result {
    guard let item = items.path(to: id).last, !item.children.isEmpty else { return .handled }
    if !expanded.contains(id) {
      expanded.insert(id)
    } else if let child = item.children.first(where: { !$0.isDisabled }) {
      selection = [child.id]
    }
    return .handled
  }

  /// Closes the item, or goes to its parent.
  private func close(_ id: ID) -> KeyPress.Result {
    let path = items.path(to: id)
    if expanded.contains(id), path.last?.children.isEmpty == false {
      expanded.remove(id)
    } else if let parent = path.dropLast().last, !parent.isDisabled {
      selection = [parent.id]
    }
    return .handled
  }

  // MARK: Moving

  /// The selection moves with its rows.
  private func dragged(_ id: ID) -> [ID] { items.topItems(selection.contains(id) ? selection : [id]) }

  private func isAllowed(_ move: CfTreeMove<ID>) -> Bool {
    let path = items.path(to: move.target)
    guard !move.ids.isEmpty, let target = path.last, !path.contains(where: { move.ids.contains($0.id) }),
      move.place != .inside || !target.isDisabled
    else { return false }
    return canMove(move)
  }

  private func perform(_ move: CfTreeMove<ID>) {
    self.move?(move)
    // The moved items stay visible.
    if move.place == .inside { expanded.insert(move.target) }
  }

  private func dropPlace(_ id: ID) -> CfTreeMove<ID>.Place? { drop?.target == id ? drop?.place : nil }

  private func startDrag(_ id: ID) -> [ID] {
    guard move != nil, rename?.id.wrappedValue == nil, let item = items.path(to: id).last, !item.isDisabled
    else { return [] }
    CfLocalDrag.current = (ObjectIdentifier(source), AnyHashable(id))
    return dragged(id)
  }

  /// The first allowed place at the height of the pointer. Without a height the pointer left the row.
  private func updateDrop(over row: CfTreeVisibleRow<ID>, _ id: AnyHashable, height share: Double?) {
    guard let share, let id = id.base as? ID, !row.item.isDisabled else {
      if drop?.target == row.id { drop = nil }
      return
    }
    let ids = dragged(id)
    // Below an open item is its first child and not the next item.
    let isOpen = expanded.contains(row.id) && !row.item.children.isEmpty
    let nearest: CfTreeMove<ID>.Place = share < 0.5 ? .before : isOpen ? .inside : .after
    let places = share < 0.3 || share > 0.7 ? [nearest, .inside] : [.inside, nearest]
    drop = places.map { CfTreeMove(ids: ids, target: row.id, place: $0) }.first(where: isAllowed)
  }

  private func performDrop() {
    if let drop { perform(drop) }
    drop = nil
  }
}

enum CfTreeFocus { case list, field }

struct CfTreeRename<ID: Hashable & Sendable> {
  let id: Binding<ID?>
  let label: LocalizedStringResource
  let action: (ID, String) -> Void
}

struct CfTreeVisibleRow<ID: Hashable & Sendable>: Identifiable {
  let item: CfTreeItem<ID>
  let level: Int
  let parent: ID?
  var id: ID { item.id }
}

/// The look and the keys of the list.
private struct CfTreeChrome<ID: Hashable & Sendable>: ViewModifier {
  let label: LocalizedStringResource
  let focus: FocusState<CfTreeFocus?>.Binding
  let isRenaming: Bool
  let menu: ((Set<ID>) -> AnyView)?
  let press: (KeyPress) -> KeyPress.Result
  let primaryAction: (Set<ID>) -> Void
  let drag: (ID) -> [ID]

  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    content
      .listStyle(.inset)
      .scrollContentBackground(.hidden)
      .environment(\.defaultMinListRowHeight, max(metrics.rowHeightMd, metrics.targetSize))
      .focused(focus, equals: .list)
      // A click on a row that a person can drag selects it, but does not give the focus to the list of the Mac.
      .simultaneousGesture(
        TapGesture().onEnded { focus.wrappedValue = .list },
        isEnabled: CfPlatform.hasPointer && !isRenaming
      )
      .contextMenu(forSelectionType: ID.self) { ids in
        menu?(ids)
      } primaryAction: {
        primaryAction($0)
      }
      .onKeyPress(phases: [.down, .repeat], action: press)
      .dragContainer(for: CfTreeDragged<ID>.self) { id in drag(id).map { CfTreeDragged(id: $0) } }
      .accessibilityLabel(Text(label))
  }
}

private struct CfTreeDragged<ID: Hashable & Sendable>: Transferable, Identifiable {
  let id: ID

  /// The data is empty and stays in the app.
  static var transferRepresentation: some TransferRepresentation {
    DataRepresentation(exportedContentType: CfLocalDrag.type) { _ in Data() }.visibility(.ownProcess)
  }
}

private struct CfTreeDrag<ID: Hashable & Sendable>: ViewModifier {
  let id: ID
  let source: CfLocalDrag.Source
  let isEnabled: Bool
  /// The dragged item is at a part of the height of the row, or it left the row.
  let update: (AnyHashable, Double?) -> Void
  let perform: () -> Void

  @State private var height = 0.0

  func body(content: Content) -> some View {
    content
      .onGeometryChange(for: Double.self) {
        $0.size.height
      } action: {
        height = $0
      }
      .draggable(containerItemID: id)
      .onDrop(
        of: [CfLocalDrag.type],
        delegate: CfLocalDrop(source: source, isEnabled: isEnabled) { id, point in
          update(id, point.map { $0.y / max(height, 1) })
        } drop: {
          perform()
        })
  }
}

extension KeyEquivalent { fileprivate static let cfF2 = KeyEquivalent("\u{F705}") }

private struct CfTreeRow<ID: Hashable & Sendable>: View {
  let row: CfTreeVisibleRow<ID>
  let isExpanded: Bool
  let rename: CfTreeRename<ID>?
  let dropPlace: CfTreeMove<ID>.Place?
  let toggle: () -> Void
  let focus: FocusState<CfTreeFocus?>.Binding

  @Environment(\.cfMetrics) private var metrics
  @State private var isHovered = false

  var body: some View {
    // One view without an `if` around it. Otherwise the list makes all rows to count their views.
    HStack(spacing: metrics.space2) {
      chevron
      if let image = row.item.systemImage {
        Image(systemName: image).frame(width: metrics.icon4_5).accessibilityHidden(true)
      }
      if let rename, rename.id.wrappedValue == row.id {
        CfTreeNameField(row: row, rename: rename, focus: focus)
      } else {
        Text(row.item.title).lineLimit(1).truncationMode(.middle)
        Spacer(minLength: 0)
        actions
      }
    }
    .cfFont(\.fontSm)
    .foregroundStyle(.cfRow(row.item.isMuted ? \.textSubtle : \.text))
    .opacity(row.item.isDisabled ? 0.55 : 1)
    .disabled(row.item.isDisabled)
    .padding(.leading, Double(row.level) * metrics.icon5)
    .frame(maxWidth: .infinity, minHeight: metrics.rowHeightMd - 8, alignment: .leading)
    .overlay { dropMark }
    .contentShape(.rect)
    .onHover { isHovered = $0 }
    .typeSelectEquivalent(Text(row.item.title))
    .accessibilityElement(children: isRenaming ? .contain : .ignore)
    // Without a trait the row has no role on the Mac.
    .accessibilityAddTraits(isRenaming ? [] : .isStaticText)
    .accessibilityLabel(row.item.title)
    .accessibilityValue(value)
    .accessibilityActions {
      if !row.item.children.isEmpty {
        Button(action: toggle) {
          isExpanded ? Text("Close", bundle: .module) : Text("Open", bundle: .module)
        }
      }
      ForEach(row.item.actions.indices, id: \.self) { index in
        Button(row.item.actions[index].title) { row.item.actions[index].action() }
      }
    }
  }

  private var isRenaming: Bool { rename?.id.wrappedValue == row.id }

  private var value: Text {
    let level = Text("Level \(row.level + 1)", bundle: .module)
    if row.item.children.isEmpty { return level }
    let state = isExpanded ? Text("Expanded", bundle: .module) : Text("Collapsed", bundle: .module)
    return Text("\(state), \(level)")
  }

  private var chevron: some View {
    Button(action: toggle) {
      Image(systemName: "chevron.forward")
        .cfFont(\.fontXs, weight: .bold)
        .foregroundStyle(.cfRow(\.textMuted))
        .rotationEffect(.degrees(isExpanded ? 90 : 0))
        .cfAnimation(.cfFast, value: isExpanded)
        .frame(width: metrics.icon5)
        .frame(maxHeight: .infinity)
        // A finger needs more space than the column has.
        .contentShape(Rectangle().inset(by: min(0, (metrics.icon5 - metrics.targetSize) / 2)))
    }
    .buttonStyle(.plain)
    // Left and Right do the same for the focused row, and the row has an action for assistive apps.
    .focusable(false)
    .accessibilityHidden(true)
    .opacity(row.item.children.isEmpty ? 0 : 1)
    .disabled(row.item.children.isEmpty)
  }

  private var actions: some View {
    ForEach(row.item.actions.indices, id: \.self) { index in
      let action = row.item.actions[index]
      Button(action: action.action) {
        Image(systemName: action.systemImage)
          .foregroundStyle(.cfRow(\.textMuted))
          .frame(width: max(metrics.controlHeightXs, metrics.targetSize))
          .frame(maxHeight: .infinity)
          .contentShape(.rect)
      }
      .buttonStyle(.plain)
      .focusable(false)
      .help(Text(action.title))
      .cfTargetOverflow()
      .opacity(isHovered || action.isActive || !CfPlatform.hasPointer ? 1 : 0)
    }
  }

  @ViewBuilder private var dropMark: some View {
    switch dropPlace {
    case .inside: RoundedRectangle(cornerRadius: metrics.radiusSm).strokeBorder(.cf(\.focus), lineWidth: 2)
    case .before: dropLine.frame(maxHeight: .infinity, alignment: .top)
    case .after: dropLine.frame(maxHeight: .infinity, alignment: .bottom)
    case nil: EmptyView()
    }
  }

  private var dropLine: some View {
    Rectangle().fill(.cf(\.focus)).frame(height: 2).padding(.leading, Double(row.level) * metrics.icon5)
  }
}

private struct CfTreeNameField<ID: Hashable & Sendable>: View {
  let row: CfTreeVisibleRow<ID>
  let rename: CfTreeRename<ID>
  let focus: FocusState<CfTreeFocus?>.Binding

  @State private var name: String
  @Environment(\.cfMetrics) private var metrics

  init(row: CfTreeVisibleRow<ID>, rename: CfTreeRename<ID>, focus: FocusState<CfTreeFocus?>.Binding) {
    self.row = row
    self.rename = rename
    self.focus = focus
    _name = State(initialValue: row.item.title)
  }

  var body: some View {
    TextField(text: $name) { Text(rename.label) }
      .textFieldStyle(.plain)
      // A name of a file is not a word. A proposal would also take the first Escape.
      .autocorrectionDisabled()
      .labelsHidden()
      .foregroundStyle(.cf(\.text))
      .padding(.horizontal, metrics.space1)
      .padding(.vertical, 2)
      .background(.cf(\.surfaceRaised), in: .rect(cornerRadius: metrics.radiusXs))
      .overlay { RoundedRectangle(cornerRadius: metrics.radiusXs).strokeBorder(.cf(\.focus), lineWidth: 2) }
      .focused(focus, equals: .field)
      .onAppear { focus.wrappedValue = .field }
      .onSubmit { finish(saves: true) }
      // The Mac ends the editing before `onKeyPress` gets the key.
      .cfOnEscape { finish(saves: false) }
      .onChange(of: focus.wrappedValue) { if focus.wrappedValue != .field { finish(saves: true) } }
  }

  private func finish(saves: Bool) {
    guard rename.id.wrappedValue == row.id else { return }
    rename.id.wrappedValue = nil
    let name = name.trimmingCharacters(in: .whitespacesAndNewlines)
    if saves, !name.isEmpty, name != row.item.title { rename.action(row.id, name) }
    focus.wrappedValue = .list
  }
}
