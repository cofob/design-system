import SwiftUI

/// A picture of `cfLightbox`.
public struct CfLightboxImage: Sendable {
  let picture: CfPicture
  let label: String
  let caption: String?

  /// - Parameter label: The text for assistive apps.
  public init(_ picture: CfPicture, label: String, caption: String? = nil) {
    self.picture = picture
    self.label = label
    self.caption = caption
  }
}

/// The names of `cfLightbox` and its buttons.
public struct CfLightboxLabels: Sendable {
  let title: LocalizedStringResource
  let close: LocalizedStringResource
  let previous: LocalizedStringResource
  let next: LocalizedStringResource

  public init(
    title: LocalizedStringResource? = nil, close: LocalizedStringResource? = nil,
    previous: LocalizedStringResource? = nil, next: LocalizedStringResource? = nil
  ) {
    self.title = title ?? LocalizedStringResource("Image viewer", bundle: .cfModule)
    self.close = close ?? LocalizedStringResource("Close", bundle: .cfModule)
    self.previous = previous ?? LocalizedStringResource("Previous image", bundle: .cfModule)
    self.next = next ?? LocalizedStringResource("Next image", bundle: .cfModule)
  }
}

extension LocalizedStringResource.BundleDescription {
  static var cfModule: Self { .atURL(Bundle.module.bundleURL) }
}

extension View {
  /// Shows pictures in the whole window:
  ///
  /// ```swift
  /// @State private var index: Int?
  ///
  /// CfMediaGrid {
  ///   CfMediaGridItem(.image(Image("Lake")), label: "A lake") { index = 0 }
  /// }
  /// .cfLightbox([CfLightboxImage(.image(Image("Lake")), label: "A lake")], index: $index)
  /// ```
  ///
  /// A swipe or an arrow key changes the picture. Two fingers, a double tap, or Command with plus and minus zoom.
  ///
  /// - Parameter index: The number of the open picture, or nil.
  public func cfLightbox(
    _ images: [CfLightboxImage], index: Binding<Int?>, labels: CfLightboxLabels = CfLightboxLabels()
  ) -> some View {
    let isPresented = Binding {
      index.wrappedValue.map(images.indices.contains) ?? false
    } set: {
      if !$0 { index.wrappedValue = nil }
    }
    return cfCover(isPresented: isPresented) { Lightbox(images: images, index: index, labels: labels) }
  }
}

private struct Lightbox: View {
  let images: [CfLightboxImage]
  @Binding var index: Int?
  let labels: CfLightboxLabels

  /// The binding is nil while the view closes.
  @State private var shown: Int?
  @State private var zoom = CfZoom()
  @State private var size = CGSize.zero
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @Environment(\.layoutDirection) private var direction

  init(images: [CfLightboxImage], index: Binding<Int?>, labels: CfLightboxLabels) {
    self.images = images
    _index = index
    self.labels = labels
    _shown = State(initialValue: index.wrappedValue)
  }

  var body: some View {
    VStack(spacing: metrics.space3) {
      Button(labels.close, systemImage: "xmark") { index = nil }
        .buttonStyle(.cfIcon(.ghost))
        .keyboardShortcut(.cancelAction)
        .frame(maxWidth: .infinity, alignment: .trailing)
      pages
      bar
    }
    .padding(metrics.space3)
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .background(.cf(\.canvas), ignoresSafeAreaEdges: .all)
    .background { keys }
    .onChange(of: shown) {
      zoom = CfZoom()
      if index != nil { index = shown }
    }
    .onChange(of: index) { if let index, index != shown { go(to: index) } }
    .accessibilityElement(children: .contain)
    .accessibilityLabel(Text(labels.title))
    .accessibilityAction(.escape) { index = nil }
    .cfReturnsFocus()
  }

  private var pages: some View {
    ScrollView(.horizontal) {
      LazyHStack(spacing: 0) {
        ForEach(images.indices, id: \.self) { number in
          LightboxPicture(image: images[number], zoom: $zoom, isShown: number == shown)
            .containerRelativeFrame([.horizontal, .vertical])
            .accessibilityHidden(number != shown)
        }
      }
      .scrollTargetLayout()
    }
    .scrollTargetBehavior(.paging)
    .scrollPosition(id: $shown)
    .scrollIndicators(.hidden)
    .scrollDisabled(zoom.isActive)
    .onGeometryChange(for: CGSize.self) {
      $0.size
    } action: {
      size = $0
    }
  }

  private var bar: some View {
    let current = shown ?? 0
    return HStack(spacing: metrics.space3) {
      step(labels.previous, "chevron.backward", -1)
      VStack(spacing: metrics.space1) {
        if images.indices.contains(current), let caption = images[current].caption {
          Text(verbatim: caption).cfText()
        }
        Text(verbatim: "\(current + 1) / \(images.count)").monospacedDigit().cfText(.sm, tone: .muted)
      }
      .multilineTextAlignment(.center)
      .frame(maxWidth: .infinity)
      .accessibilityElement(children: .combine)
      step(labels.next, "chevron.forward", 1)
    }
    .opacity(images.count > 1 || images.first?.caption != nil ? 1 : 0)
  }

  private func step(_ label: LocalizedStringResource, _ symbol: String, _ step: Int) -> some View {
    Button(label, systemImage: symbol) { go(by: step) }
      .buttonStyle(.cfIcon(.ghost))
      .disabled(!images.indices.contains((shown ?? 0) + step))
      .opacity(images.count > 1 ? 1 : 0)
      .accessibilityHidden(images.count < 2)
  }

  private func go(to index: Int) {
    withAnimation(reduceMotion ? nil : .cfNormal) { shown = index }
  }

  private func go(by step: Int) {
    let target = (shown ?? 0) + step
    if images.indices.contains(target) { go(to: target) }
  }

  /// The keys. The visible buttons do not have them, because iPadOS keeps the old state of a disabled button for its key.
  private var keys: some View {
    Group {
      Button {
        go(by: direction == .leftToRight ? -1 : 1)
      } label: {
        Color.clear
      }
      .keyboardShortcut(.leftArrow, modifiers: [])
      Button {
        go(by: direction == .leftToRight ? 1 : -1)
      } label: {
        Color.clear
      }
      .keyboardShortcut(.rightArrow, modifiers: [])
      Button {
        zoom.zoom(by: 1.5, in: size)
      } label: {
        Text("Zoom in", bundle: .module)
      }
      .keyboardShortcut("+")
      Button {
        zoom.zoom(by: 1 / 1.5, in: size)
      } label: {
        Text("Zoom out", bundle: .module)
      }
      .keyboardShortcut("-")
      Button {
        zoom = CfZoom()
      } label: {
        Text("Actual size", bundle: .module)
      }
      .keyboardShortcut("0")
    }
    .buttonStyle(.plain)
    .opacity(0)
    .allowsHitTesting(false)
    .accessibilityHidden(true)
  }
}

private struct LightboxPicture: View {
  let image: CfLightboxImage
  @Binding var zoom: CfZoom
  let isShown: Bool

  @GestureState private var pinch: MagnifyGesture.Value?
  @GestureState private var drag = CGSize.zero
  @State private var size = CGSize.zero

  var body: some View {
    let zoom = isShown ? current : CfZoom()
    PictureView(picture: image.picture, contentMode: .fit, showsProgress: true)
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      .scaleEffect(zoom.scale)
      .offset(zoom.offset)
      .contentShape(.rect)
      .clipped()
      .onGeometryChange(for: CGSize.self) {
        $0.size
      } action: {
        size = $0
      }
      .gesture(
        SpatialTapGesture(count: 2).onEnded { tap in
          withAnimation(.cfNormal) {
            if self.zoom.isActive {
              self.zoom = CfZoom()
            } else {
              let anchor = UnitPoint(x: tap.location.x / size.width, y: tap.location.y / size.height)
              self.zoom.zoom(by: 2.5, at: anchor, in: size)
            }
          }
        }
      )
      .gesture(
        DragGesture().updating($drag) { value, drag, _ in drag = value.translation }
          .onEnded { self.zoom.move(by: $0.translation, in: size) },
        isEnabled: zoom.isActive
      )
      .simultaneousGesture(
        MagnifyGesture().updating($pinch) { value, pinch, _ in pinch = value }
          .onEnded { self.zoom.zoom(by: $0.magnification, at: $0.startAnchor, in: size) }
      )
      .accessibilityElement()
      .accessibilityLabel(Text(verbatim: image.label))
      .accessibilityAddTraits(.isImage)
      .accessibilityZoomAction { action in
        self.zoom.zoom(by: action.direction == .zoomIn ? 1.5 : 1 / 1.5, in: size)
      }
  }

  /// With the gestures that are not at their end.
  private var current: CfZoom {
    var zoom = zoom
    if let pinch { zoom.zoom(by: pinch.magnification, at: pinch.startAnchor, in: size) }
    zoom.move(by: drag, in: size)
    return zoom
  }
}
