import SwiftUI

public enum CfAlertVariant: String, Sendable, CaseIterable {
  case `default`
  /// A line at the top of the window, without a border at its sides.
  case banner
}

/// A message that stays on the page:
///
/// ```swift
/// CfAlert("Build failed", message: "2 of 214 tests failed.", tone: .danger) {
///   Button("Run again") {}.buttonStyle(.cf(.secondary, size: .sm))
/// }
/// ```
///
/// For a question use the stock `alert` or `cfConfirm`, and for the short result of an action use `cfToasts`.
public struct CfAlert<Content: View>: View {
  let title: LocalizedStringResource?
  let message: LocalizedStringResource?
  let tone: CfTone
  let variant: CfAlertVariant
  let systemImage: String?
  let announces: Bool
  var dismissLabel: LocalizedStringResource?
  var dismiss: (() -> Void)?
  let content: Content

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - announces: VoiceOver reads the alert when it appears. Use it for an alert after an action.
  ///   - content: Buttons or links below the message.
  public init(
    _ title: LocalizedStringResource? = nil, message: LocalizedStringResource? = nil, tone: CfTone = .info,
    variant: CfAlertVariant = .default, systemImage: String? = nil, announces: Bool = false,
    @ViewBuilder content: () -> Content = { EmptyView() }
  ) {
    self.title = title
    self.message = message
    self.tone = tone
    self.variant = variant
    self.systemImage = systemImage
    self.announces = announces
    self.content = content()
  }

  /// Shows a close button. The action removes the alert.
  ///
  /// - Parameter label: The name of the button for assistive apps.
  public func onDismiss(_ label: LocalizedStringResource? = nil, action: @escaping () -> Void) -> CfAlert {
    var alert = self
    alert.dismissLabel = label
    alert.dismiss = action
    return alert
  }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: variant == .banner ? 0 : metrics.radiusLg)
    HStack(alignment: .top, spacing: metrics.space3) {
      HStack(alignment: .firstTextBaseline, spacing: metrics.space3) {
        if let systemImage {
          Image(systemName: systemImage).fontWeight(.medium).accessibilityHidden(true)
        }
        VStack(alignment: .leading, spacing: metrics.space2) {
          VStack(alignment: .leading, spacing: metrics.space1) {
            if let title { Text(title).cfFont(\.fontMd, weight: .semibold) }
            if let message { Text(message) }
          }
          .accessibilityElement(children: .combine)
          if Content.self != EmptyView.self {
            content.tint(CfColor(token: textColor)).padding(.top, metrics.space1)
          }
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      if let dismiss { closeButton(dismiss) }
    }
    .foregroundStyle(.cf(textColor))
    .padding(.horizontal, metrics.space4)
    .padding(.vertical, metrics.space3)
    .background(.cf(tone.surface), in: shape)
    .overlay {
      if variant == .banner {
        VStack {
          line
          Spacer(minLength: 0)
          line
        }
      } else {
        shape.strokeBorder(.cf(borderColor))
      }
    }
    .accessibilityElement(children: .contain)
    .onAppear {
      let text = [title, message].compactMap { $0.map { String(localized: $0) } }.joined(separator: ". ")
      if announces && !text.isEmpty { AccessibilityNotification.Announcement(text).post() }
    }
  }

  private var line: some View { Rectangle().fill(.cf(borderColor)).frame(height: 1) }

  private func closeButton(_ action: @escaping () -> Void) -> some View {
    // The button does not make a line of text higher.
    let overflow = (max(metrics.controlHeightSm, metrics.targetSize) - metrics.space6) / 2
    return Button(action: action) {
      Label {
        dismissLabel.map { Text($0) } ?? Text("Close", bundle: .module)
      } icon: {
        Image(systemName: "xmark")
      }
    }
    .buttonStyle(.cfIcon(.ghost, size: .sm, tone: tone))
    .padding(-overflow)
  }

  private var textColor: CfColor.Token { tone == .neutral ? \.text : tone.text }

  private var borderColor: CfColor.Token { tone == .accent ? \.accent : tone.border }
}
