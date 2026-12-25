import PhotosUI
import SwiftUI
import UniformTypeIdentifiers

/// A field that selects files with the pickers of the OS or by drag and drop.
///
/// The files are copies in the temporary directory of the app. If a type is an image or a video, an iPhone and an iPad
/// also offer the photo library. They offer the camera if the app has `NSCameraUsageDescription` in its Info.plist.
public struct CfFileUpload: View {
  let label: LocalizedStringResource
  @Binding var files: [URL]
  let prompt: LocalizedStringResource?
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let required: Bool
  let thumbnails: Bool
  let state: (URL) -> CfFileState?
  let onRetry: ((URL) -> Void)?
  let rules: CfFileRules

  /// - Parameters:
  ///   - types: The accepted types.
  ///   - prompt: "Choose files or drag them here" by default, or "Choose files" on an iPhone.
  ///   - maxSize: The largest size of one file in bytes.
  ///   - thumbnails: Shows a small preview of each image.
  ///   - state: The progress or the error of the upload of a file.
  ///   - onRetry: Adds a button to each file with an error.
  public init(
    _ label: LocalizedStringResource,
    files: Binding<[URL]>,
    types: [UTType] = [.item],
    multiple: Bool = false,
    maxFiles: Int? = nil,
    maxSize: Int? = nil,
    prompt: LocalizedStringResource? = nil,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false,
    thumbnails: Bool = false,
    labels: CfFileUploadLabels = CfFileUploadLabels(),
    state: @escaping (URL) -> CfFileState? = { _ in nil },
    onRetry: ((URL) -> Void)? = nil
  ) {
    self.label = label
    _files = files
    self.prompt = prompt
    self.hint = hint
    _error = CfFieldError(error)
    self.required = required
    self.thumbnails = thumbnails
    self.state = state
    self.onRetry = onRetry
    rules = CfFileRules(
      types: types, multiple: multiple, maxFiles: maxFiles, maxSize: maxSize, labels: labels)
  }

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.horizontalSizeClass) private var sizeClass
  @State private var problem: LocalizedStringResource?
  @State private var isDropTarget = false
  @State private var isImporting = false
  @State private var isPickingPhotos = false
  @State private var isTakingPhoto = false
  @State private var photos: [PhotosPickerItem] = []

  public var body: some View {
    CfFieldScaffold(hint: nil, error: shownError) {
      zone
      if !files.isEmpty { list }
    } label: {
      CfFieldLabel(text: label, required: required)
    }
    .opacity(isEnabled ? 1 : 0.55)
    .fileImporter(
      isPresented: $isImporting, allowedContentTypes: rules.types, allowsMultipleSelection: rules.multiple
    ) { result in
      if case .success(let urls) = result { copy(urls) }
    }
    .photosPicker(
      isPresented: $isPickingPhotos, selection: $photos,
      maxSelectionCount: rules.multiple ? rules.maxFiles.map { max(1, $0 - files.count) } : 1,
      matching: takesVideos ? takesImages ? .any(of: [.images, .videos]) : .videos : .images
    )
    .onChange(of: photos) { loadPhotos() }
    .cfCamera(isPresented: $isTakingPhoto) { add([$0]) }
  }

  private var shownError: LocalizedStringResource? { problem ?? error }

  // MARK: Choose

  /// A general type such as `item` takes everything.
  private func takes(_ type: UTType) -> Bool {
    rules.types.contains { $0.conforms(to: type) || type.conforms(to: $0) }
  }
  private var takesImages: Bool { takes(.image) }
  private var takesVideos: Bool { takes(.movie) }

  @ViewBuilder private var zone: some View {
    Group {
      if CfPlatform.hasPhotoLibrary && (takesImages || takesVideos) {
        Menu {
          Button {
            isPickingPhotos = true
          } label: {
            Label {
              Text("Photo library", bundle: .module)
            } icon: {
              Image(systemName: "photo.on.rectangle")
            }
          }
          if takesImages && CfPlatform.hasCamera {
            Button {
              isTakingPhoto = true
            } label: {
              Label {
                Text("Take a photo", bundle: .module)
              } icon: {
                Image(systemName: "camera")
              }
            }
          }
          Button {
            isImporting = true
          } label: {
            Label {
              Text("Choose files", bundle: .module)
            } icon: {
              Image(systemName: "folder")
            }
          }
        } label: {
          zoneLabel
        }
      } else {
        Button {
          isImporting = true
        } label: {
          zoneLabel
        }
      }
    }
    .buttonStyle(CfDropZoneStyle(isInvalid: problem != nil || $error, isDropTarget: isDropTarget))
    .focusEffectDisabled()
    .dropDestination(for: CfPickedFile.self) { items, _ in
      guard isEnabled else { return false }
      add(items.map(\.url))
      return !items.isEmpty
    } isTargeted: {
      isDropTarget = $0 && isEnabled
    }
    .cfFieldAccessibility(label, required: required, message: shownError ?? hint)
    .accessibilityValue(promptText)
  }

  private var promptText: Text {
    if let prompt { return Text(prompt) }
    // Two apps next to each other do not fit on an iPhone.
    return sizeClass == .compact
      ? Text("Choose files", bundle: .module) : Text("Choose files or drag them here", bundle: .module)
  }

  private var zoneLabel: some View {
    VStack(spacing: metrics.space2) {
      promptText.cfFont(\.fontMd, weight: .semibold).foregroundStyle(.cf(\.textStrong))
      if let hint { Text(hint).cfFont(\.fontSm).foregroundStyle(.cf(\.textMuted)) }
    }
    .multilineTextAlignment(.center)
  }

  private func add(_ incoming: [URL]) {
    let result = rules.add(incoming, to: files)
    problem = result.message
    if result.files != files { files = result.files }
  }

  private func copy(_ urls: [URL]) {
    Task {
      let copies = await Task.detached { urls.compactMap { try? CfPickedFile.copy($0) } }.value
      add(copies)
      if copies.count < urls.count { problem = rules.labels.rejected(urls.count - copies.count) }
    }
  }

  private func loadPhotos() {
    let items = photos
    guard !items.isEmpty else { return }
    photos = []
    Task {
      var urls: [URL] = []
      for item in items {
        if let file = try? await item.loadTransferable(type: CfPickedFile.self) { urls.append(file.url) }
      }
      add(urls)
      if urls.count < items.count { problem = rules.labels.rejected(items.count - urls.count) }
    }
  }

  // MARK: Files

  private var list: some View {
    VStack(spacing: metrics.space1) {
      ForEach(files, id: \.self) { file in
        CfFileRow(
          file: file, state: state(file), thumbnail: thumbnails, labels: rules.labels,
          retry: onRetry.map { retry in { retry(file) } }
        ) {
          problem = nil
          files.removeAll { $0 == file }
        }
      }
    }
    .accessibilityElement(children: .contain)
    .accessibilityLabel(Text(rules.labels.files))
  }
}

private struct CfDropZoneStyle: ButtonStyle {
  let isInvalid: Bool
  let isDropTarget: Bool

  func makeBody(configuration: Configuration) -> some View {
    Face(style: self, configuration: configuration)
  }

  private struct Face: View {
    let style: CfDropZoneStyle
    let configuration: ButtonStyleConfiguration

    @Environment(\.cfMetrics) private var metrics
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.isFocused) private var isFocused
    @Environment(\.cofobTheme) private var theme
    @State private var isHovered = false

    var body: some View {
      let shape = RoundedRectangle(cornerRadius: metrics.radiusLg)
      let isActive = isEnabled && (style.isDropTarget || isHovered || configuration.isPressed || isFocused)
      let height: Double =
        switch theme.density {
        case .comfortable: 128
        case .compact: 112
        case .dense: 96
        }
      configuration.label
        .padding(metrics.space5)
        .frame(maxWidth: .infinity, minHeight: height)
        .background(.cf(isActive ? \.accentSoft : \.surface), in: shape)
        .overlay {
          shape.strokeBorder(
            .cf(style.isInvalid ? \.danger : isActive ? \.accent : \.borderStrong),
            style: StrokeStyle(lineWidth: 1, dash: [4, 3]))
        }
        .cfFocusRing(isFocused, cornerRadius: metrics.radiusLg)
        .contentShape(.rect)
        .onHover { isHovered = $0 }
        .cfAnimation(.cfFast, value: isActive)
    }
  }
}

private struct CfFileRow: View {
  let file: URL
  let state: CfFileState?
  let thumbnail: Bool
  let labels: CfFileUploadLabels
  let retry: (() -> Void)?
  let remove: () -> Void

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.dynamicTypeSize) private var textSize

  private var failure: LocalizedStringResource? {
    if case .failed(let message) = state { message } else { nil }
  }

  var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusMd)
    let layout =
      textSize.isAccessibilitySize || failure != nil && retry != nil
      ? AnyLayout(VStackLayout(alignment: .trailing, spacing: 0))
      : AnyLayout(HStackLayout(spacing: metrics.space3))
    layout {
      HStack(spacing: metrics.space3) {
        if thumbnail { CfThumbnail(file: file) }
        details.frame(maxWidth: .infinity, alignment: .leading)
      }
      HStack(spacing: metrics.space2) {
        if failure != nil, let retry { button(labels.retry, \.accent, action: retry) }
        button(labels.remove, \.danger, action: remove)
      }
    }
    .padding(.vertical, metrics.space1)
    .padding(.leading, metrics.space3)
    .padding(.trailing, metrics.space1)
    .background(.cf(\.surfaceRaised), in: shape)
    .overlay { shape.strokeBorder(.cf(failure == nil ? \.border : \.danger)) }
    .onChange(of: state) { old, new in announce(from: old, to: new) }
  }

  @ViewBuilder private var details: some View {
    let size = Text(Int64(CfFileRules.size(of: file)), format: .byteCount(style: .file))
      .foregroundStyle(.cf(\.textMuted))
    VStack(alignment: .leading, spacing: metrics.space1) {
      Text("\(Text(verbatim: file.lastPathComponent).foregroundStyle(.cf(\.text))) \(size)")
        .cfFont(\.fontSm)
      switch state {
      case .progress(let value) where value >= 1:
        Text(labels.uploaded).cfFont(\.fontSm).foregroundStyle(.cf(\.textMuted))
      case .progress(let value):
        ProgressView(value: max(0, value)).tint(CfColor.cf(\.accentSolid)).accessibilityLabel(
          Text(verbatim: name))
      case .failed(let message): Text(message).cfFont(\.fontSm).foregroundStyle(.cf(\.danger))
      case nil: EmptyView()
      }
    }
    .padding(.vertical, metrics.space1)
  }

  private var name: String { file.lastPathComponent }

  private func button(
    _ title: LocalizedStringResource, _ color: CfColor.Token, action: @escaping () -> Void
  ) -> some View {
    Button(action: action) {
      Text(title)
        .cfFont(\.fontSm)
        .foregroundStyle(.cf(color))
        .padding(.horizontal, metrics.space2)
        .frame(minHeight: metrics.controlHeightXs)
        .cfTarget()
        .contentShape(.rect)
    }
    .buttonStyle(.plain)
    .accessibilityLabel(Text("\(Text(title)) \(Text(verbatim: name))"))
  }

  private func announce(from old: CfFileState?, to new: CfFileState?) {
    let message: LocalizedStringResource? =
      switch new {
      case .failed(let message): message
      case .progress(let value) where value >= 1: labels.uploaded
      default: nil
      }
    guard let message else { return }
    AccessibilityNotification.Announcement("\(name): \(String(localized: message))").post()
  }
}

/// A small preview of an image, or a symbol for another file.
private struct CfThumbnail: View {
  let file: URL

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.displayScale) private var scale
  private let side = 40.0
  @State private var image: CGImage?

  var body: some View {
    ZStack {
      if let image {
        Image(decorative: image, scale: scale).resizable().scaledToFill()
      } else {
        Image(systemName: "doc").foregroundStyle(.cf(\.textMuted))
      }
    }
    .frame(width: side, height: side)
    .clipShape(.rect(cornerRadius: metrics.radiusSm))
    .accessibilityHidden(true)
    .task(id: file) {
      let pixels = side * scale
      let file = file
      image = await Task.detached { Self.thumbnail(of: file, pixels: pixels) }.value
    }
  }

  nonisolated private static func thumbnail(of file: URL, pixels: Double) -> CGImage? {
    guard let source = CGImageSourceCreateWithURL(file as CFURL, nil) else { return nil }
    let options: [CFString: Any] = [
      kCGImageSourceCreateThumbnailFromImageAlways: true,
      kCGImageSourceCreateThumbnailWithTransform: true,
      kCGImageSourceThumbnailMaxPixelSize: pixels * 2,
    ]
    return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
  }
}
