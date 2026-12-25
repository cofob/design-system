import SwiftUI

/// Buttons for the pages of a list: `CfPagination("Search results", page: $page, totalPages: 20)`.
///
/// A list that loads more rows while the person scrolls needs no pages.
public struct CfPagination: View {
  let label: LocalizedStringResource?
  @Binding var page: Int
  let totalPages: Int
  let siblingCount: Int
  let pages: [LocalizedStringResource]
  let previousLabel: LocalizedStringResource?
  let nextLabel: LocalizedStringResource?
  let pageLabel: LocalizedStringResource?

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - label: The name of the group for assistive apps.
  ///   - siblingCount: The number of pages at each side of the current one.
  ///   - pageLabel: The word before the number of a page for assistive apps.
  public init(
    _ label: LocalizedStringResource? = nil, page: Binding<Int>, totalPages: Int, siblingCount: Int = 1,
    previousLabel: LocalizedStringResource? = nil, nextLabel: LocalizedStringResource? = nil,
    pageLabel: LocalizedStringResource? = nil
  ) {
    self.init(
      label, page: page, totalPages: totalPages, siblingCount: siblingCount, pages: [],
      previousLabel: previousLabel, nextLabel: nextLabel, pageLabel: pageLabel)
  }

  /// - Parameter pages: The names of the pages, such as years. The first one is page 1.
  public init(
    _ label: LocalizedStringResource? = nil, page: Binding<Int>, pages: [LocalizedStringResource],
    previousLabel: LocalizedStringResource? = nil, nextLabel: LocalizedStringResource? = nil
  ) {
    self.init(
      label, page: page, totalPages: pages.count, siblingCount: pages.count, pages: pages,
      previousLabel: previousLabel, nextLabel: nextLabel, pageLabel: nil)
  }

  private init(
    _ label: LocalizedStringResource?, page: Binding<Int>, totalPages: Int, siblingCount: Int,
    pages: [LocalizedStringResource], previousLabel: LocalizedStringResource?,
    nextLabel: LocalizedStringResource?, pageLabel: LocalizedStringResource?
  ) {
    self.label = label
    _page = page
    self.totalPages = totalPages
    self.siblingCount = siblingCount
    self.pages = pages
    self.previousLabel = previousLabel
    self.nextLabel = nextLabel
    self.pageLabel = pageLabel
  }

  public var body: some View {
    let visible = Self.visiblePages(page: page, totalPages: totalPages, siblingCount: siblingCount)
    CfInline(gap: .xs) {
      Button {
        // A page after the last one steps back into the range.
        page = max(1, min(page - 1, totalPages))
      } label: {
        previousLabel.map { Text($0) } ?? Text("Previous", bundle: .module)
      }
      .disabled(page <= 1)
      .buttonStyle(CfPageButtonStyle())
      ForEach(visible, id: \.self) { number in
        if number > 1 && !visible.contains(number - 1) {
          Text(verbatim: "…")
            .foregroundStyle(.cf(\.textMuted))
            .frame(minWidth: metrics.controlHeightMd)
            .accessibilityHidden(true)
        }
        pageButton(number)
      }
      Button {
        page = max(1, page + 1)
      } label: {
        nextLabel.map { Text($0) } ?? Text("Next", bundle: .module)
      }
      .disabled(page >= totalPages)
      .buttonStyle(CfPageButtonStyle())
    }
    .cfArea(label.map { Text($0) } ?? Text("Pages", bundle: .module))
  }

  @ViewBuilder private func pageButton(_ number: Int) -> some View {
    let button = Button {
      page = number
    } label: {
      if pages.isEmpty { Text(number, format: .number).monospacedDigit() } else { Text(pages[number - 1]) }
    }
    .buttonStyle(CfPageButtonStyle(isCurrent: number == page))
    .accessibilityAddTraits(number == page ? .isSelected : [])
    if pages.isEmpty {
      button.accessibilityLabel(
        pageLabel.map { Text("\(Text($0)) \(number, format: .number)") }
          ?? Text("Page \(number)", bundle: .module))
    } else {
      button
    }
  }

  /// The first page, the last page, and the pages around the current one.
  static func visiblePages(page: Int, totalPages: Int, siblingCount: Int) -> [Int] {
    guard totalPages > 0 else { return [] }
    let near = (page - siblingCount)...(page + siblingCount)
    var visible = Set(near.filter { (1...totalPages).contains($0) } + [1, totalPages])
    // The points take the same space as one page.
    for number in visible where visible.contains(number + 2) { visible.insert(number + 1) }
    return visible.sorted()
  }
}

private struct CfPageButtonStyle: PrimitiveButtonStyle {
  var isCurrent = false

  func makeBody(configuration: Configuration) -> some View {
    CfPageButton(isCurrent: isCurrent, configuration: configuration)
  }
}

private struct CfPageButton: View {
  let isCurrent: Bool
  let configuration: PrimitiveButtonStyleConfiguration

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    let button = Button(action: configuration.trigger) {
      configuration.label.cfFont(\.fontMd, weight: isCurrent ? .semibold : .normal)
    }
    switch theme.style {
    case .cofob: button.buttonStyle(Drawing(isCurrent: isCurrent)).focusEffectDisabled()
    case .system:
      button
        .modifier(CfSystemButtonStyle(variant: isCurrent ? .primary : .ghost))
        .frame(minWidth: metrics.controlHeightMd)
        .controlSize(CfPlatform.controlSize(.md, density: theme.density))
        .cfTarget()
    }
  }

  private struct Drawing: ButtonStyle {
    let isCurrent: Bool

    func makeBody(configuration: Configuration) -> some View {
      Face(isCurrent: isCurrent, configuration: configuration)
    }
  }

  private struct Face: View {
    let isCurrent: Bool
    let configuration: ButtonStyleConfiguration

    @Environment(\.cfMetrics) private var metrics

    var body: some View {
      let height = metrics.controlHeightMd
      CfButtonFace(
        colors: isCurrent
          ? CfButtonColors(text: \.accentContrast, background: \.accent, hover: \.accentHover)
          : CfButtonColors(
            text: \.text, background: \.transparent, hover: \.surfaceMuted, border: Optional(\.transparent)),
        height: height, width: height, padding: metrics.space2,
        isPressed: configuration.isPressed, label: configuration.label)
    }
  }
}
