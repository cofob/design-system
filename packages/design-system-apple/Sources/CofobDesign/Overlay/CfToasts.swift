import SwiftUI

extension View {
  /// Shows the toasts of a `CfToaster` above this view and puts it in the environment.
  ///
  /// The toasts stay in the safe area, so they do not cover the keyboard. Use the modifier around the content of a
  /// window. In a `TabView` or a sheet use it again for the content there, because the bar and the sheet are above.
  ///
  /// - Parameters:
  ///   - duration: The time until a toast closes. `.zero` keeps the toasts.
  ///   - limit: The number of toasts at the same time. A new one closes the oldest.
  ///   - position: A corner or an edge. On an iPhone the toasts have the width of the screen.
  ///   - label: The name of the group for assistive apps.
  ///   - closeLabel: The name of the close button for assistive apps.
  public func cfToasts(
    duration: Duration = .seconds(5), limit: Int = 5, position: Alignment = .bottomTrailing,
    label: LocalizedStringResource? = nil, closeLabel: LocalizedStringResource? = nil
  ) -> some View {
    modifier(
      CfToastHost(duration: duration, limit: limit, position: position, label: label, closeLabel: closeLabel))
  }
}

private struct CfToastHost: ViewModifier {
  let duration: Duration
  let limit: Int
  let position: Alignment
  let label: LocalizedStringResource?
  let closeLabel: LocalizedStringResource?

  @State private var toaster = CfToaster()
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  func body(content: Content) -> some View {
    content
      .environment(toaster)
      .overlay(alignment: position) {
        VStack(spacing: metrics.space2) {
          ForEach(toaster.items) { item in
            CfToastView(item: item, duration: item.toast.duration ?? duration, closeLabel: closeLabel) {
              toaster.dismiss(item.id)
            }
            .transition(
              reduceMotion
                ? .opacity : .move(edge: position.vertical == .top ? .top : .bottom).combined(with: .opacity))
          }
        }
        .frame(maxWidth: 384)
        .padding(metrics.space4)
        .animation(reduceMotion ? .cfFast : .cfNormal, value: toaster.items.map(\.id))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label.map { Text($0) } ?? Text("Notifications", bundle: .module))
        .accessibilityHidden(toaster.items.isEmpty)
      }
      .onChange(of: limit, initial: true) { toaster.limit = limit }
  }
}

struct CfToastView: View {
  let item: CfToaster.Item
  let duration: Duration
  let closeLabel: LocalizedStringResource?
  let dismiss: () -> Void

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.accessibilityVoiceOverEnabled) private var isVoiceOver
  @State private var isHovered = false
  @State private var offset = 0.0

  var body: some View {
    let toast = item.toast
    HStack(alignment: .top, spacing: metrics.space3) {
      VStack(alignment: .leading, spacing: metrics.space1) {
        VStack(alignment: .leading, spacing: metrics.space1) {
          HStack(spacing: metrics.space2) {
            if toast.isPending { CfSpinner() }
            Text(toast.title).cfFont(\.fontMd, weight: .semibold).foregroundStyle(.cf(\.textStrong))
          }
          if let description = toast.description {
            Text(description).cfFont(\.fontSm).monospacedDigit().foregroundStyle(.cf(\.textMuted))
          }
        }
        .accessibilityElement(children: .combine)
        .accessibilityValue(toast.isPending ? Text("Loading", bundle: .module) : Text(verbatim: ""))
        if let action = toast.action {
          Button {
            action.perform()
            dismiss()
          } label: {
            Text(action.label)
          }
          .buttonStyle(.cf(.ghost, size: .sm))
          // The text of the button starts below the title.
          .padding(.leading, theme.style == .cofob ? -metrics.space3 : 0)
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      Button(action: dismiss) {
        Label {
          closeLabel.map { Text($0) } ?? Text("Close", bundle: .module)
        } icon: {
          Image(systemName: "xmark")
        }
      }
      .buttonStyle(.cfIcon(.ghost, size: .xs, tone: .neutral))
      .padding(
        theme.style == .cofob ? -(max(metrics.controlHeightXs, metrics.targetSize) - metrics.space6) / 2 : 0)
    }
    .padding(metrics.space4)
    .modifier(CfToastFace(tone: toast.tone))
    .contentShape(.rect)
    .onHover { isHovered = $0 }
    .offset(x: offset)
    .opacity(1 - min(abs(offset) / 300, 0.6))
    .gesture(swipe, isEnabled: !CfPlatform.hasPointer)
    .accessibilityElement(children: .contain)
    .accessibilityAction(.escape, dismiss)
    .task(id: item.version) { await close() }
  }

  private var swipe: some Gesture {
    DragGesture()
      .onChanged { offset = $0.translation.width }
      .onEnded { value in
        if abs(value.predictedEndTranslation.width) > 160 {
          dismiss()
        } else {
          withAnimation(.cfNormal) { offset = 0 }
        }
      }
  }

  /// Closes the toast after its time, but not while the person reads it.
  private func close() async {
    guard !item.toast.isPending, duration > .zero else { return }
    do {
      try await Task.sleep(for: duration)
      while isHovered || offset != 0 || (isVoiceOver && item.toast.action != nil) {
        try await Task.sleep(for: .seconds(1))
      }
      dismiss()
    } catch {
      // The toast changed or closed.
    }
  }
}

private struct CfToastFace: ViewModifier {
  let tone: CfToast.Tone

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusLg)
    switch theme.style {
    case .cofob:
      content
        .background { shape.fill(.cf(\.surfaceRaised)).cfShadow(.md) }
        .overlay { shape.strokeBorder(.cf(border)) }
    case .system:
      content
        .overlay { if tone != .neutral { shape.strokeBorder(.cf(border)) } }
        .glassEffect(.regular, in: shape)
    }
  }

  private var border: CfColor.Token {
    switch tone {
    case .neutral: \.border
    case .success: \.successBorder
    case .warning: \.warningBorder
    case .danger: \.dangerBorder
    }
  }
}
