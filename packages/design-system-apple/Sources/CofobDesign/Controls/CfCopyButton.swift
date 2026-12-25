import SwiftUI

public enum CfCopyState: String, Sendable, CaseIterable {
  case idle, copied, error
}

/// The texts of a control that copies. `nil` is the default text.
public struct CfCopyLabels: Sendable {
  var copy: LocalizedStringResource?
  var copied: LocalizedStringResource?
  var error: LocalizedStringResource?
  var copiedMessage: LocalizedStringResource?
  var errorMessage: LocalizedStringResource?

  /// - Parameters:
  ///   - copiedMessage: The announcement for assistive apps.
  ///   - errorMessage: The announcement for assistive apps if the text is not copied.
  public init(
    copy: LocalizedStringResource? = nil, copied: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil, copiedMessage: LocalizedStringResource? = nil,
    errorMessage: LocalizedStringResource? = nil
  ) {
    self.copy = copy
    self.copied = copied
    self.error = error
    self.copiedMessage = copiedMessage
    self.errorMessage = errorMessage
  }

  func text(_ state: CfCopyState) -> Text {
    switch state {
    case .idle: copy.map { Text($0) } ?? Text("Copy", bundle: .module)
    case .copied: copied.map { Text($0) } ?? Text("Copied", bundle: .module)
    case .error: error.map { Text($0) } ?? Text("Try again", bundle: .module)
    }
  }

  func message(_ state: CfCopyState) -> String {
    state == .copied
      ? String(localized: copiedMessage ?? LocalizedStringResource("Copied to clipboard.", bundle: .module))
      : String(
        localized: errorMessage ?? LocalizedStringResource("Could not copy to clipboard.", bundle: .module))
  }
}

/// A button that copies a text.
public struct CfCopyButton: View {
  let value: String
  let labels: CfCopyLabels
  let variant: CfButtonVariant
  let size: CfControlSize
  let iconOnly: Bool
  let resetAfter: Duration
  let onStateChange: (CfCopyState) -> Void

  /// - Parameter resetAfter: The time until the button shows its first text again.
  public init(
    _ value: String, labels: CfCopyLabels = CfCopyLabels(), variant: CfButtonVariant = .secondary,
    size: CfControlSize = .md, iconOnly: Bool = false, resetAfter: Duration = .seconds(1.8),
    onStateChange: @escaping (CfCopyState) -> Void = { _ in }
  ) {
    self.value = value
    self.labels = labels
    self.variant = variant
    self.size = size
    self.iconOnly = iconOnly
    self.resetAfter = resetAfter
    self.onStateChange = onStateChange
  }

  public var body: some View {
    CfCopyAction(value: value, labels: labels, resetAfter: resetAfter, onStateChange: onStateChange) {
      state, copy in
      let button = Button(action: copy) {
        Label {
          labels.text(state)
        } icon: {
          Image(systemName: state.icon)
        }
      }
      if iconOnly {
        button.buttonStyle(.cfIcon(variant, size: iconSize, tone: state.tone)).help(labels.text(state))
      } else {
        button.buttonStyle(.cf(variant, size: size)).environment(\.cfButtonTone, state.tone)
      }
    }
  }

  private var iconSize: CfIconSize {
    switch size {
    case .sm: .sm
    case .md: .md
    case .lg: .lg
    }
  }
}

extension CfCopyState {
  var icon: String {
    switch self {
    case .idle: "square.on.square"
    case .copied: "checkmark"
    case .error: "exclamationmark"
    }
  }

  var tone: CfTone? {
    switch self {
    case .idle: nil
    case .copied: .success
    case .error: .danger
    }
  }
}

/// The states of all controls that copy.
struct CfCopyAction<Content: View>: View {
  let value: String
  let labels: CfCopyLabels
  let resetAfter: Duration
  let onStateChange: (CfCopyState) -> Void
  @ViewBuilder let content: (CfCopyState, @escaping () -> Void) -> Content

  @Environment(\.cfClipboard) private var clipboard
  @Environment(\.cfSleep) private var sleep
  @State private var state = CfCopyState.idle
  @State private var attempt = 0

  var body: some View {
    content(state) {
      state = clipboard.write(value) ? .copied : .error
      attempt += 1
      AccessibilityNotification.Announcement(labels.message(state)).post()
    }
    .onChange(of: state) { onStateChange(state) }
    .task(id: attempt) {
      guard attempt > 0, (try? await sleep.wait(resetAfter)) != nil else { return }
      state = .idle
    }
  }
}

/// The clipboard of the OS. Tests replace it, so that they do not change the clipboard of the person.
final class CfClipboard: Sendable {
  static let system = CfClipboard { CfPlatform.writeClipboard($0) }

  let write: @MainActor @Sendable (String) -> Bool

  init(write: @escaping @MainActor @Sendable (String) -> Bool) { self.write = write }
}

final class CfSleep: Sendable {
  static let system = CfSleep { try await Task.sleep(for: $0) }

  let wait: @Sendable (Duration) async throws -> Void

  init(wait: @escaping @Sendable (Duration) async throws -> Void) { self.wait = wait }
}

extension EnvironmentValues {
  @Entry var cfClipboard = CfClipboard.system
  /// Tests replace it, so that they do not depend on the time.
  @Entry var cfSleep = CfSleep.system
}
