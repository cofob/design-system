import SwiftUI

/// A list without items:
///
/// ```swift
/// CfEmptyState("No posts", systemImage: "doc.text", description: "Posts are private until you publish them.") {
///   Button("Create a post") {}.buttonStyle(.cf(size: .sm))
/// }
/// ```
///
/// With the style `system` it is a stock `ContentUnavailableView`.
public struct CfEmptyState<Actions: View>: View {
  let title: LocalizedStringResource
  let systemImage: String?
  let description: Text?
  let actions: Actions

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  public init(
    _ title: LocalizedStringResource, systemImage: String? = nil, description: LocalizedStringResource? = nil,
    @ViewBuilder actions: () -> Actions = { EmptyView() }
  ) {
    self.init(title, systemImage: systemImage, description: description.map { Text($0) }, actions: actions)
  }

  /// For a description with marks, such as `Text("Press \(Text("N").cfCode()).")`.
  public init(
    _ title: LocalizedStringResource, systemImage: String? = nil, description: Text?,
    @ViewBuilder actions: () -> Actions = { EmptyView() }
  ) {
    self.title = title
    self.systemImage = systemImage
    self.description = description
    self.actions = actions()
  }

  public var body: some View {
    switch theme.style {
    case .system:
      // The secondary color of the OS has a contrast of 3.4:1.
      ContentUnavailableView {
        if let systemImage {
          Label {
            Text(title)
          } icon: {
            Image(systemName: systemImage).foregroundStyle(.cf(\.textMuted))
          }
        } else {
          Text(title)
        }
      } description: {
        description.foregroundStyle(.cf(\.textMuted))
      } actions: {
        actions
      }
      .frame(maxWidth: .infinity)
      .fixedSize(horizontal: false, vertical: true)
    case .cofob:
      let shape = RoundedRectangle(cornerRadius: metrics.radiusXl)
      VStack(spacing: metrics.space3) {
        if let systemImage {
          Image(systemName: systemImage)
            .cfFont(\.font2xl)
            .foregroundStyle(.cf(\.textMuted))
            .accessibilityHidden(true)
        }
        Text(title)
          .cfFont(\.fontXl, weight: .semibold)
          .foregroundStyle(.cf(\.textStrong))
          .accessibilityAddTraits(.isHeader)
        if let description { description.cfText(tone: .muted).frame(maxWidth: 544) }
        actions
      }
      .multilineTextAlignment(.center)
      .padding(.vertical, metrics.space10)
      .padding(.horizontal, metrics.space6)
      .frame(maxWidth: .infinity)
      .overlay { shape.strokeBorder(.cf(\.borderStrong), style: StrokeStyle(lineWidth: 1, dash: [4, 3])) }
    }
  }
}
