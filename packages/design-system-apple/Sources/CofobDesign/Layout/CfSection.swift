import SwiftUI

public enum CfSectionLayout: String, Sendable, CaseIterable {
  case stacked, sideBySide
}

public enum CfSurface: String, Sendable, CaseIterable {
  case canvas, subtle, accent
}

/// A part of a page with a title. In a `Form` or a `List` use `Section`.
public struct CfSection<Content: View>: View {
  let title: LocalizedStringResource?
  let eyebrow: LocalizedStringResource?
  let description: LocalizedStringResource?
  let titleSize: CfHeadingSize
  let layout: CfSectionLayout
  let spacing: CfControlSize
  let surface: CfSurface
  let content: Content

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - eyebrow: A short text above the title.
  ///   - layout: `sideBySide` puts the title next to the content if the width is 704 pt or more.
  ///   - spacing: The space above and below.
  public init(
    _ title: LocalizedStringResource? = nil, eyebrow: LocalizedStringResource? = nil,
    description: LocalizedStringResource? = nil, titleSize: CfHeadingSize = .xl,
    layout: CfSectionLayout = .stacked, spacing: CfControlSize = .md, surface: CfSurface = .canvas,
    @ViewBuilder content: () -> Content
  ) {
    self.title = title
    self.eyebrow = eyebrow
    self.description = description
    self.titleSize = titleSize
    self.layout = layout
    self.spacing = spacing
    self.surface = surface
    self.content = content()
  }

  public var body: some View {
    Group {
      if layout == .sideBySide {
        SideLayout(gap: metrics.space8, sideIndex: 0, sideWidth: { min(max(192, $0 / 4), 352) }) {
          header
          column { content }
        }
      } else {
        column {
          if title != nil || eyebrow != nil || description != nil {
            header.padding(.bottom, metrics.space4)
          }
          content
        }
      }
    }
    .padding(surface == .canvas ? 0 : metrics.space6)
    .background(.cf(background), in: .rect(cornerRadius: metrics.radiusXl))
    .padding(.vertical, margin)
    .accessibilityElement(children: .contain)
    .accessibilityLabel(title.map { Text($0) } ?? Text(verbatim: ""))
  }

  private var header: some View {
    column(spacing: metrics.space2) {
      if let eyebrow {
        Text(eyebrow)
          .textCase(.uppercase)
          .cfFont(\.fontXs, weight: .bold)
          .tracking(0.5)
          .foregroundStyle(.cf(\.accent))
      }
      if let title { Text(title).cfHeading(.h2, size: titleSize) }
      if let description { Text(description).cfText(tone: .muted) }
    }
  }

  private func column(spacing: Double = 0, @ViewBuilder _ content: () -> some View) -> some View {
    VStack(alignment: .leading, spacing: spacing, content: content)
      .frame(maxWidth: .infinity, alignment: .leading)
  }

  private var margin: Double {
    switch spacing {
    case .sm: metrics.space6
    case .md: metrics.space10
    case .lg: metrics.space16
    }
  }

  private var background: CfColor.Token {
    switch surface {
    case .canvas: \.transparent
    case .subtle: \.surfaceMuted
    case .accent: \.accentSoft
    }
  }
}
