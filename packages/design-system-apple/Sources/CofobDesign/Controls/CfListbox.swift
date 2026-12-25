import SwiftUI

/// A row of a `CfListbox`.
public struct CfListboxItem<ID: Hashable & Sendable>: Identifiable, Sendable {
  public let id: ID
  public let label: LocalizedStringResource
  public let description: LocalizedStringResource?
  let isMuted: Bool
  let isDisabled: Bool

  /// - Parameter isMuted: Less important than the other rows, but it can be selected.
  public init(
    _ label: LocalizedStringResource, id: ID, description: LocalizedStringResource? = nil,
    isMuted: Bool = false, isDisabled: Bool = false
  ) {
    self.id = id
    self.label = label
    self.description = description
    self.isMuted = isMuted
    self.isDisabled = isDisabled
  }
}

/// A visible list that selects one or several rows.
///
/// It has the height of its rows, so that it can stand in a page. For a list that fills a column use `List`.
/// The arrow keys, Home, End, and typed letters move the selection.
public struct CfListbox<ID: Hashable & Sendable, Leading: View, Meta: View, Trailing: View>: View {
  public typealias Item = CfListboxItem<ID>

  let label: LocalizedStringResource
  @Binding var selection: Set<ID>
  let items: [Item]
  let multiple: Bool
  let typeahead: Bool
  let onOpen: ((ID) -> Void)?
  let leading: (Item) -> Leading
  let meta: (Item) -> Meta
  let trailing: (Item) -> Trailing

  /// - Parameters:
  ///   - label: The name for assistive apps.
  ///   - typeahead: Set it to false to keep the letter keys for shortcuts.
  ///   - onOpen: Runs after Return, a double click, or on a touch device a tap.
  ///   - leading: Content before the label, such as an icon.
  ///   - meta: Short text at the end of the first line, such as a time. The label and the description then have one
  ///     line each.
  ///   - trailing: Content at the end of the row.
  public init(
    _ label: LocalizedStringResource,
    selection: Binding<Set<ID>>,
    items: [Item],
    multiple: Bool = false,
    typeahead: Bool = true,
    onOpen: ((ID) -> Void)? = nil,
    @ViewBuilder leading: @escaping (Item) -> Leading,
    @ViewBuilder meta: @escaping (Item) -> Meta,
    @ViewBuilder trailing: @escaping (Item) -> Trailing
  ) {
    self.label = label
    _selection = selection
    self.items = items
    self.multiple = multiple
    self.typeahead = typeahead
    self.onOpen = onOpen
    self.leading = leading
    self.meta = meta
    self.trailing = trailing
  }

  /// Rows without `meta`.
  public init(
    _ label: LocalizedStringResource,
    selection: Binding<Set<ID>>,
    items: [Item],
    multiple: Bool = false,
    typeahead: Bool = true,
    onOpen: ((ID) -> Void)? = nil,
    @ViewBuilder leading: @escaping (Item) -> Leading,
    @ViewBuilder trailing: @escaping (Item) -> Trailing
  ) where Meta == EmptyView {
    self.init(
      label, selection: selection, items: items, multiple: multiple, typeahead: typeahead, onOpen: onOpen,
      leading: leading, meta: { _ in EmptyView() }, trailing: trailing)
  }

  /// Rows with only a label and a description.
  public init(
    _ label: LocalizedStringResource,
    selection: Binding<Set<ID>>,
    items: [Item],
    multiple: Bool = false,
    typeahead: Bool = true,
    onOpen: ((ID) -> Void)? = nil
  ) where Leading == EmptyView, Meta == EmptyView, Trailing == EmptyView {
    self.init(
      label, selection: selection, items: items, multiple: multiple, typeahead: typeahead, onOpen: onOpen,
      leading: { _ in EmptyView() }, meta: { _ in EmptyView() }, trailing: { _ in EmptyView() })
  }

  @State private var cursor = CfRowCursor<ID>()
  @FocusState private var isFocused: Bool

  public var body: some View {
    let current = cursor.current(in: rows, selection: selection)
    VStack(spacing: 0) {
      ForEach(items) { item in
        row(item, hasKeyboard: isFocused && item.id == current)
      }
    }
    .focusable()
    .focused($isFocused)
    .focusEffectDisabled()
    .onKeyPress(phases: [.down, .repeat], action: press)
    .accessibilityElement(children: .contain)
    .accessibilityLabel(Text(label))
  }

  private var rows: [CfRowCursor<ID>.Row] {
    items.map { .init(id: $0.id, label: String(localized: $0.label), isDisabled: $0.isDisabled) }
  }

  private func row(_ item: Item, hasKeyboard: Bool) -> some View {
    let isSelected = selection.contains(item.id)
    return Button {
      let keys = CfPlatform.clickModifiers
      isFocused = true
      select(item.id, toggle: keys.contains(.command), extend: keys.contains(.shift))
      if CfPlatform.opensWithOnePress && !multiple { onOpen?(item.id) }
    } label: {
      CfListboxRow(
        item: item, isSelected: isSelected, leading: leading(item), meta: meta(item), trailing: trailing(item)
      )
    }
    .buttonStyle(CfListboxRowStyle(isSelected: isSelected, isMuted: item.isMuted, hasKeyboard: hasKeyboard))
    .focusable(false)
    .simultaneousGesture(
      TapGesture(count: 2).onEnded { if !CfPlatform.opensWithOnePress { onOpen?(item.id) } }
    )
    .disabled(item.isDisabled)
    .accessibilityElement(children: .combine)
    .accessibilityAddTraits(isSelected ? [.isButton, .isSelected] : .isButton)
    .accessibilityActions {
      if let onOpen {
        Button {
          onOpen(item.id)
        } label: {
          Text("Open", bundle: .module)
        }
      }
    }
    .id(item.id)
  }

  private func select(_ id: ID, toggle: Bool = false, extend: Bool = false) {
    let next = cursor.select(
      id, in: selection, rows: rows, multiple: multiple, toggle: toggle, extend: extend)
    if next != selection { selection = next }
  }

  private func press(_ key: KeyPress) -> KeyPress.Result {
    guard !key.modifiers.contains(.option), let current = cursor.current(in: rows, selection: selection)
    else {
      return .ignored
    }
    let extend = key.modifiers.contains(.shift)
    let command = !key.modifiers.isDisjoint(with: [.command, .control])
    let offset: Int? =
      switch key.key {
      case .downArrow: 1
      case .upArrow: -1
      case .home: -items.count
      case .end: items.count
      default: nil
      }
    if let offset {
      guard let id = cursor.row(after: offset, in: rows, selection: selection) else { return .ignored }
      // Command moves the keyboard without a change of the selection.
      if command { cursor.active = id } else { select(id, extend: extend) }
      return .handled
    }
    switch key.key {
    case .space:
      select(current, toggle: !extend, extend: extend)
      return .handled
    case .return:
      guard let onOpen, !rows.contains(where: { $0.id == current && $0.isDisabled }) else { return .ignored }
      onOpen(current)
      return .handled
    default: break
    }
    if multiple && command && key.characters.lowercased() == "a" {
      selection = Set(items.filter { !$0.isDisabled }.map(\.id))
      return .handled
    }
    guard typeahead, !command, key.characters.rangeOfCharacter(from: .alphanumerics) != nil else {
      return .ignored
    }
    if let id = cursor.type(key.characters, at: .now, in: rows, selection: selection) { select(id) }
    return .handled
  }
}

/// The content of a row.
private struct CfListboxRow<ID: Hashable & Sendable, Leading: View, Meta: View, Trailing: View>: View {
  let item: CfListboxItem<ID>
  let isSelected: Bool
  let leading: Leading
  let meta: Meta
  let trailing: Trailing

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.dynamicTypeSize) private var textSize

  private var hasMeta: Bool { Meta.self != EmptyView.self }
  /// Large text needs all lines and the full width.
  private var isLarge: Bool { textSize.isAccessibilitySize }

  var body: some View {
    let content = isLarge ? AnyLayout(VStackLayout(alignment: .leading, spacing: metrics.space1)) : inline
    content {
      if Leading.self != EmptyView.self {
        // Symbols have different widths.
        leading.frame(minWidth: 24).foregroundStyle(tint ?? .cf(\.text)).accessibilityHidden(true)
      }
      VStack(alignment: .leading, spacing: metrics.space0_5) {
        line {
          Text(item.label).cfFont(\.fontMd, weight: isSelected || hasMeta ? .semibold : .normal)
            .lineLimit(hasMeta && !isLarge ? 1 : nil)
        } end: {
          meta.cfFont(\.fontXs).foregroundStyle(tint ?? .cf(\.textMuted))
        }
        line {
          if let description = item.description {
            Text(description).cfFont(\.fontSm).foregroundStyle(.cf(\.textMuted))
              .lineLimit(hasMeta && !isLarge ? 1 : nil)
          }
        } end: {
          if hasMeta { end }
        }
      }
      if !hasMeta { end }
    }
    .multilineTextAlignment(.leading)
    .monospacedDigit()
  }

  private var inline: AnyLayout {
    AnyLayout(HStackLayout(spacing: hasMeta ? metrics.space3 : metrics.space2))
  }

  private var end: some View {
    trailing.cfFont(\.fontSm).foregroundStyle(tint ?? .cf(\.textMuted))
  }

  /// The color of a selected or a muted row.
  private var tint: CfColor? { isSelected ? .cf(\.accent) : item.isMuted ? .cf(\.textSubtle) : nil }

  private func line(@ViewBuilder start: () -> some View, @ViewBuilder end: () -> some View) -> some View {
    HStack(spacing: metrics.space2) {
      start()
      Spacer(minLength: 0)
      end()
    }
  }
}

private struct CfListboxRowStyle: ButtonStyle {
  let isSelected: Bool
  let isMuted: Bool
  let hasKeyboard: Bool

  func makeBody(configuration: Configuration) -> some View {
    Face(style: self, configuration: configuration)
  }

  private struct Face: View {
    let style: CfListboxRowStyle
    let configuration: ButtonStyleConfiguration

    @Environment(\.cfMetrics) private var metrics
    @Environment(\.isEnabled) private var isEnabled
    @State private var isHovered = false

    var body: some View {
      let shape = RoundedRectangle(cornerRadius: metrics.radiusSm)
      let isActive = isEnabled && (isHovered || configuration.isPressed)
      configuration.label
        .foregroundStyle(.cf(style.isSelected ? \.accent : style.isMuted ? \.textSubtle : \.text))
        .opacity(isEnabled ? 1 : 0.55)
        .padding(.horizontal, metrics.space3)
        .padding(.vertical, metrics.controlPaddingBlockSm)
        .frame(
          maxWidth: .infinity, minHeight: max(metrics.rowHeightMd, metrics.targetSize), alignment: .leading
        )
        .background(
          .cf(style.isSelected ? \.accentSoft : isActive ? \.surfaceMuted : \.transparent), in: shape
        )
        .overlay {
          if style.hasKeyboard { shape.strokeBorder(.cf(\.focus), lineWidth: metrics.focusWidth) }
        }
        .contentShape(.rect)
        .onHover { isHovered = $0 }
    }
  }
}
