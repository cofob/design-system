import SwiftUI

/// A section of a page, for `CfTableOfContents`.
public struct CfTableOfContentsItem: Identifiable, Sendable {
  public let id: String
  let label: String
  let children: [CfTableOfContentsItem]

  public init(_ label: String, id: String, children: [CfTableOfContentsItem] = []) {
    self.label = label
    self.id = id
    self.children = children
  }
}

/// Links to the sections of a page:
///
/// ```swift
/// CfTableOfContents(items: items, activeId: $section)
/// ScrollView { Text("Delivery").cfHeading(.h3).cfSection("delivery") }.cfSections(activeId: $section)
/// ```
///
/// With the same binding, a press on a link scrolls to its section, and scrolling changes the active link.
public struct CfTableOfContents: View {
  let title: Text
  let items: [CfTableOfContentsItem]
  @Binding var activeId: String?

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - label: The title above the links. The default is "On this page".
  ///   - activeId: The section that the person reads.
  public init(
    _ label: LocalizedStringResource? = nil, items: [CfTableOfContentsItem], activeId: Binding<String?>
  ) {
    title = label.map { Text($0) } ?? Text("On this page", bundle: .module)
    self.items = items
    _activeId = activeId
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      title
        .cfFont(\.fontSm, weight: .semibold)
        .foregroundStyle(.cf(\.textStrong))
        .padding(.bottom, metrics.space2)
        .accessibilityAddTraits(.isHeader)
      ForEach(Self.rows(of: items), id: \.item.id) { row in
        Button {
          activeId = row.item.id
        } label: {
          Text(verbatim: row.item.label)
        }
        .buttonStyle(CfTableOfContentsStyle(isActive: row.item.id == activeId, level: row.level))
        .focusEffectDisabled()
        .accessibilityRemoveTraits(.isButton)
        .accessibilityAddTraits(row.item.id == activeId ? [.isLink, .isSelected] : .isLink)
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .cfArea(title)
  }

  nonisolated static func rows(of items: [CfTableOfContentsItem], level: Int = 0) -> [(
    item: CfTableOfContentsItem, level: Int
  )] {
    items.flatMap { [($0, level)] + rows(of: $0.children, level: level + 1) }
  }
}

private struct CfTableOfContentsStyle: ButtonStyle {
  let isActive: Bool
  let level: Int

  func makeBody(configuration: Configuration) -> some View {
    CfTableOfContentsLink(isActive: isActive, level: level, configuration: configuration)
  }
}

private struct CfTableOfContentsLink: View {
  let isActive: Bool
  let level: Int
  let configuration: ButtonStyleConfiguration

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isFocused) private var isFocused
  @State private var isHovered = false

  var body: some View {
    let isStrong = isHovered || configuration.isPressed
    configuration.label
      .multilineTextAlignment(.leading)
      .cfFont(\.fontSm, weight: isActive ? .semibold : .normal)
      .foregroundStyle(.cf(isActive ? \.accent : isStrong ? \.textStrong : \.textMuted))
      .padding(.vertical, metrics.space1_5)
      .padding(.leading, [metrics.space3, metrics.space6][min(level, 1)] + (level > 1 ? metrics.space3 : 0))
      .padding(.trailing, metrics.space3)
      .frame(maxWidth: .infinity, minHeight: metrics.targetSize, alignment: .leading)
      .overlay(alignment: .leading) { Rectangle().fill(.cf(isActive ? \.accent : \.border)).frame(width: 2) }
      .contentShape(.rect)
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusXs)
      .onHover { isHovered = $0 }
  }
}

// MARK: Sections

extension View {
  /// Marks the start of a section in a scroll view with `cfSections(activeId:)`.
  public func cfSection(_ id: String) -> some View {
    background(alignment: .top) {
      GeometryReader { geometry in
        Color.clear.preference(
          key: CfSectionTops.self, value: [id: geometry.frame(in: .scrollView(axis: .vertical)).minY])
      }
    }
    .id(id)
  }

  /// Connects a `ScrollView` with the section that a person reads: scrolling changes the binding, and a new value scrolls
  /// to the section.
  public func cfSections(activeId: Binding<String?>) -> some View {
    modifier(CfSections(activeId: activeId))
  }
}

/// The distance of each section from the top of the visible part.
private struct CfSectionTops: PreferenceKey {
  static let defaultValue: [String: Double] = [:]

  static func reduce(value: inout [String: Double], nextValue: () -> [String: Double]) {
    value.merge(nextValue()) { $1 }
  }
}

private struct CfSections: ViewModifier {
  @Binding var activeId: String?

  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var tops: [String: Double] = [:]
  @State private var scroll = CfSectionScroll(offset: 0, height: 0, end: 0)
  /// The value that scrolling gave the binding.
  @State private var reported: String?
  /// The page scrolls to the section of a link. It goes past other sections.
  @State private var isGoing = false
  /// How far the section of the link is from the top.
  @State private var distance = 0.0
  @State private var hasScrolled = false

  func body(content: Content) -> some View {
    ScrollViewReader { reader in
      content
        .onPreferenceChange(CfSectionTops.self) {
          tops = $0
          update()
        }
        .onScrollGeometryChange(for: CfSectionScroll.self) { geometry in
          CfSectionScroll(
            offset: geometry.contentOffset.y + geometry.contentInsets.top,
            height: geometry.containerSize.height,
            end: geometry.contentSize.height + geometry.contentInsets.top + geometry.contentInsets.bottom
              - geometry.containerSize.height)
        } action: { old, new in
          scroll = new
          if old.offset != new.offset { hasScrolled = true }
          update()
        }
        .onScrollPhaseChange { old, new in
          guard old == .animating || new == .tracking || new == .interacting else { return }
          isGoing = false
          // The animation can end at another place, and then no scrolling follows.
          update()
        }
        .onChange(of: activeId) {
          guard let activeId, activeId != reported else { return }
          reported = activeId
          isGoing = !hasArrived(at: activeId)
          distance = abs(tops[activeId] ?? 0)
          withAnimation(reduceMotion ? nil : .cfNormal) { reader.scrollTo(activeId, anchor: .top) }
        }
    }
  }

  private func update() {
    guard hasScrolled else { return }
    if isGoing, let activeId {
      // Another scroll can stop the animation without a new phase. The page then moves away from the section.
      let last = distance
      distance = abs(tops[activeId] ?? 0)
      isGoing = !hasArrived(at: activeId) && distance <= last + 1
      if isGoing || hasArrived(at: activeId) { return }
    }
    let active = scroll.activeSection(tops: tops)
    guard active != reported else { return }
    reported = active
    activeId = active
  }

  /// The section is at the top, or the page cannot scroll further.
  private func hasArrived(at id: String) -> Bool {
    let top = tops[id] ?? 0
    return abs(top) < 1 || top > 0 && scroll.offset >= scroll.end - 0.5
  }
}

struct CfSectionScroll: Equatable {
  let offset: Double
  let height: Double
  /// The largest offset.
  let end: Double

  /// The last section with its start in the upper part of the visible area. At the end of the page it is the last one,
  /// because the last sections can be too short to come to the top.
  func activeSection(tops: [String: Double]) -> String? {
    let order = tops.sorted { ($0.value, $0.key) < ($1.value, $1.key) }
    return offset > 0 && offset >= end - 0.5 ? order.last?.key : order.last { $0.value <= height * 0.3 }?.key
  }
}
