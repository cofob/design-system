import SwiftUI

/// A file of a message.
public struct CfAttachment: Identifiable, Sendable {
  public let id: String
  public let name: String
  public let size: Int64?
  public let thumbnail: CfPicture?
  public var progress: Double?
  public var error: String?

  /// - Parameters:
  ///   - size: The size in bytes.
  ///   - thumbnail: A small picture in place of the file type.
  ///   - progress: From 0 to 1 during the upload.
  ///   - error: Why the upload failed.
  public init(
    _ id: String, name: String, size: Int64? = nil, thumbnail: CfPicture? = nil, progress: Double? = nil,
    error: String? = nil
  ) {
    self.id = id
    self.name = name
    self.size = size
    self.thumbnail = thumbnail
    self.progress = progress
    self.error = error
  }

  /// Up to four letters of the file extension.
  var type: String {
    guard let type = name.split(separator: ".", omittingEmptySubsequences: false).dropFirst().last,
      (1...4).contains(type.count), type.allSatisfy({ $0.isASCII && ($0.isLetter || $0.isNumber) })
    else { return "" }
    return type.uppercased()
  }
}

/// The names of the buttons of a `CfAttachmentList` for assistive apps.
public struct CfAttachmentLabels: Sendable {
  let remove: @Sendable (String) -> LocalizedStringResource
  let retry: @Sendable (String) -> LocalizedStringResource

  public init(
    remove: (@Sendable (String) -> LocalizedStringResource)? = nil,
    retry: (@Sendable (String) -> LocalizedStringResource)? = nil
  ) {
    self.remove = remove ?? { LocalizedStringResource("Remove \($0)", bundle: .cfModule) }
    self.retry = retry ?? { LocalizedStringResource("Try \($0) again", bundle: .cfModule) }
  }
}

/// The files of a message:
///
/// ```swift
/// CfAttachmentList([CfAttachment("1", name: "Route.pdf", size: 48_200)], onOpen: { id in open(id) })
/// ```
public struct CfAttachmentList: View {
  let items: [CfAttachment]
  let label: LocalizedStringResource?
  let labels: CfAttachmentLabels
  let onOpen: ((String) -> Void)?
  let onRemove: ((String) -> Void)?
  let onRetry: ((String) -> Void)?

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - label: The name of the list for assistive apps, "Attachments" by default.
  ///   - onRemove: Adds a button that removes a file.
  ///   - onRetry: Adds a button to each file with an error.
  public init(
    _ items: [CfAttachment], label: LocalizedStringResource? = nil,
    labels: CfAttachmentLabels = CfAttachmentLabels(), onOpen: ((String) -> Void)? = nil,
    onRemove: ((String) -> Void)? = nil, onRetry: ((String) -> Void)? = nil
  ) {
    self.items = items
    self.label = label
    self.labels = labels
    self.onOpen = onOpen
    self.onRemove = onRemove
    self.onRetry = onRetry
  }

  public var body: some View {
    InlineLayout(gap: metrics.space2, align: .center, justify: .start) {
      ForEach(items) { item in
        HStack(spacing: 0) {
          if let onOpen {
            Button {
              onOpen(item.id)
            } label: {
              AttachmentText(item: item).contentShape(.rect)
            }
            .buttonStyle(CfMediaButtonStyle(cornerRadius: metrics.radiusMd))
            .focusEffectDisabled()
          } else {
            AttachmentText(item: item).accessibilityElement(children: .combine)
          }
          if item.error != nil, let onRetry {
            Button {
              onRetry(item.id)
            } label: {
              Label {
                Text(labels.retry(item.name))
              } icon: {
                Image(systemName: "arrow.clockwise")
              }
            }
          }
          if let onRemove {
            Button {
              onRemove(item.id)
            } label: {
              Label {
                Text(labels.remove(item.name))
              } icon: {
                Image(systemName: "xmark")
              }
            }
          }
        }
        .buttonStyle(.cfIcon(.ghost, size: .sm))
        .background(.cf(\.surface), in: .rect(cornerRadius: metrics.radiusMd))
        .overlay {
          RoundedRectangle(cornerRadius: metrics.radiusMd)
            .strokeBorder(.cf(item.error == nil ? \.border : \.danger))
            .allowsHitTesting(false)
        }
      }
    }
    .cfArea(label.map { Text($0) } ?? Text("Attachments", bundle: .module))
  }
}

private struct AttachmentText: View {
  let item: CfAttachment

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.dynamicTypeSize) private var typeSize

  var body: some View {
    HStack(spacing: metrics.space2) {
      // The name has the type too, and it needs the space with the largest text.
      if item.thumbnail != nil || !typeSize.isAccessibilitySize {
        mark
          .frame(width: metrics.space10, height: metrics.space10)
          .background(.cf(\.accentSoft))
          .clipShape(.rect(cornerRadius: metrics.radiusSm))
          .accessibilityHidden(true)
      }
      ChatColumn(spacing: 0, maxWidth: 224 * metrics.densityScale) {
        Text(verbatim: item.name).lineLimit(1).truncationMode(.middle)
          .cfFont(\.fontSm, weight: .medium)
          .foregroundStyle(.cf(\.textStrong))
        if let error = item.error {
          Text(verbatim: error).cfFont(\.fontXs).foregroundStyle(.cf(\.danger))
        } else if let progress = item.progress {
          CfBar(fraction: progress, color: \.accent)
            .scaleEffect(y: 0.4)
            .frame(width: metrics.space10)
            .accessibilityElement()
            .accessibilityLabel(Text("Upload", bundle: .module))
            .accessibilityValue(Text(progress, format: .percent.precision(.fractionLength(0))))
        } else if let size = item.size {
          Text(size, format: .byteCount(style: .file)).cfFont(\.fontXs).foregroundStyle(.cf(\.textMuted))
        }
      }
    }
    .padding(metrics.space1)
    .padding(.trailing, metrics.space1)
    .frame(minHeight: metrics.targetSize)
  }

  @ViewBuilder private var mark: some View {
    if let thumbnail = item.thumbnail {
      PictureView(picture: thumbnail, contentMode: .fill)
    } else {
      DrawnText(
        text: Text(verbatim: item.type)
          .font(.custom(CfFontWeight.semibold.fontName, fixedSize: 11))
          .foregroundStyle(.cf(\.accent))
      )
      .padding(.horizontal, metrics.space1)
    }
  }
}
