import SwiftUI

public enum CfMediaGridVariant: Equatable, Sendable {
  /// Shows all of each picture in one or two columns.
  case fit
  /// Shows many small squares.
  case tiles(minWidth: Double = 112)
}

/// Pictures and other media:
///
/// ```swift
/// CfMediaGrid {
///   CfMediaGridItem(.image(Image("Ridge")), label: "A ridge at sunset", caption: "Autumn")
/// }
/// ```
public struct CfMediaGrid<Content: View>: View {
  let variant: CfMediaGridVariant
  let content: Content

  @Environment(\.cfMetrics) private var metrics

  /// - Parameter content: A `CfMediaGridItem` for each picture.
  public init(_ variant: CfMediaGridVariant = .fit, @ViewBuilder content: () -> Content) {
    self.variant = variant
    self.content = content()
  }

  public var body: some View {
    Group {
      switch variant {
      case .fit: GridLayout(columns: 2, minColumnWidth: 276, gap: metrics.space2, align: .start) { content }
      case .tiles(let width):
        GridLayout(columns: nil, minColumnWidth: width, gap: metrics.space1, align: .start) { content }
      }
    }
    .environment(\.cfMediaTiles, variant != .fit)
  }
}

/// A picture of a `CfMediaGrid`.
public struct CfMediaGridItem<Content: View>: View {
  let label: String?
  let caption: String?
  let action: (() -> Void)?
  let content: Content

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfMediaTiles) private var isTile

  /// - Parameters:
  ///   - label: The name of the button if there is an action.
  ///   - caption: The text below the picture. A tile does not show it.
  ///   - action: For example, opens a `cfLightbox`.
  ///   - content: Other media, such as a video.
  public init(
    label: String? = nil, caption: String? = nil,
    action: (() -> Void)? = nil,
    @ViewBuilder content: () -> Content
  ) {
    self.label = label
    self.caption = caption
    self.action = action
    self.content = content()
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: metrics.space2) {
      if let action {
        Button(action: action) { media }
          .buttonStyle(CfMediaButtonStyle(cornerRadius: radius))
          .focusEffectDisabled()
          .modifier(OptionalLabel(label: label))
      } else {
        media
      }
      if let caption, !isTile { Text(verbatim: caption).cfText(.sm, tone: .muted) }
    }
  }

  private var radius: Double { isTile ? metrics.radiusMd : metrics.radiusLg }

  @ViewBuilder private var media: some View {
    let shape = RoundedRectangle(cornerRadius: radius)
    if isTile {
      Color.clear.aspectRatio(1, contentMode: .fit)
        .overlay { content }
        .background(.cf(\.surfaceMuted))
        .clipShape(shape)
    } else {
      content
        .frame(maxWidth: .infinity)
        .background(.cf(\.surfaceMuted))
        .clipShape(shape)
        .overlay { shape.strokeBorder(.cf(\.border)) }
    }
  }
}

private struct OptionalLabel: ViewModifier {
  let label: String?

  func body(content: Content) -> some View {
    if let label { content.accessibilityLabel(Text(verbatim: label)) } else { content }
  }
}

extension CfMediaGridItem where Content == CfMediaPicture {
  /// - Parameters:
  ///   - size: The size of a picture from the network in pixels, so that the page does not move when it loads.
  ///   - label: The text for assistive apps. They skip a picture without a text.
  ///   - caption: The text below the picture. A tile does not show it.
  ///   - action: For example, opens a `cfLightbox`.
  public init(
    _ picture: CfPicture, size: CGSize? = nil, label: String?, caption: String? = nil,
    action: (() -> Void)? = nil
  ) {
    self.init(label: label, caption: caption, action: action) {
      CfMediaPicture(picture: picture, size: size, label: label)
    }
  }
}

/// The picture of a `CfMediaGridItem`.
public struct CfMediaPicture: View {
  let picture: CfPicture
  let size: CGSize?
  let label: String?

  @Environment(\.cfMediaTiles) private var isTile

  public var body: some View {
    PictureView(picture: picture, contentMode: isTile ? .fill : .fit)
      .aspectRatio(isTile ? nil : size.map { $0.width / $0.height }, contentMode: .fit)
      .frame(maxHeight: isTile ? nil : 416)
      .cfPicture(label)
  }
}

/// A button that is a picture.
struct CfMediaButtonStyle: ButtonStyle {
  let cornerRadius: Double

  func makeBody(configuration: Configuration) -> some View {
    CfMediaButton(cornerRadius: cornerRadius, configuration: configuration)
  }
}

private struct CfMediaButton: View {
  let cornerRadius: Double
  let configuration: ButtonStyleConfiguration

  @Environment(\.isFocused) private var isFocused

  var body: some View {
    configuration.label
      .opacity(configuration.isPressed ? 0.8 : 1)
      .contentShape(.rect(cornerRadius: cornerRadius))
      .cfFocusRing(isFocused, cornerRadius: cornerRadius)
  }
}

extension EnvironmentValues {
  @Entry fileprivate var cfMediaTiles = false
}
