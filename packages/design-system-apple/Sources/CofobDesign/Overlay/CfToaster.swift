import SwiftUI

/// A short message above the content.
public struct CfToast: Identifiable, Sendable {
  public struct Action: Sendable {
    let label: LocalizedStringResource
    let perform: @MainActor @Sendable () -> Void

    public init(_ label: LocalizedStringResource, perform: @escaping @MainActor @Sendable () -> Void) {
      self.label = label
      self.perform = perform
    }
  }

  public enum Tone: String, Sendable, CaseIterable {
    case neutral, success, warning, danger
  }

  public let id: UUID
  public var title: LocalizedStringResource
  public var description: LocalizedStringResource?
  public var tone: Tone
  public var action: Action?
  /// The time until the toast closes. `.zero` keeps it until the person closes it. The default is the one of `cfToasts`.
  public var duration: Duration?
  /// Shows a spinner and keeps the toast.
  public var isPending: Bool

  public init(
    _ title: LocalizedStringResource, description: LocalizedStringResource? = nil, tone: Tone = .neutral,
    action: Action? = nil, duration: Duration? = nil, isPending: Bool = false
  ) {
    id = UUID()
    self.title = title
    self.description = description
    self.tone = tone
    self.action = action
    self.duration = duration
    self.isPending = isPending
  }
}

/// Shows toasts. `cfToasts()` puts it in the environment:
///
/// ```swift
/// @Environment(CfToaster.self) private var toaster
///
/// Button("Save changes") { toaster.show(CfToast("Changes saved")) }
/// ```
@MainActor @Observable public final class CfToaster {
  struct Item: Identifiable {
    var toast: CfToast
    /// A change starts the time again.
    var version = 0

    var id: UUID { toast.id }
  }

  private(set) var items: [Item] = []
  var limit: Int

  public init(limit: Int = 5) {
    self.limit = limit
  }

  /// The visible toasts, the newest one last.
  public var toasts: [CfToast] { items.map(\.toast) }

  @discardableResult public func show(_ toast: CfToast) -> CfToast.ID {
    items.append(Item(toast: toast))
    items.removeFirst(max(0, items.count - limit))
    announce(toast)
    return toast.id
  }

  /// Changes a visible toast. Returns `false` if it is closed.
  @discardableResult public func update(_ id: CfToast.ID, change: (inout CfToast) -> Void) -> Bool {
    guard let index = items.firstIndex(where: { $0.id == id }) else { return false }
    let title = items[index].toast.title
    change(&items[index].toast)
    items[index].version += 1
    // Each step of a task would be too much to hear.
    if items[index].toast.title != title { announce(items[index].toast) }
    return true
  }

  public func dismiss(_ id: CfToast.ID) { items.removeAll { $0.id == id } }

  public func dismissAll() { items = [] }

  /// Shows a pending toast during a task and then its result.
  public func run<Value: Sendable>(
    pending: LocalizedStringResource, operation: () async throws -> Value, success: (Value) -> CfToast,
    failure: (any Error) -> CfToast
  ) async {
    let id = show(CfToast(pending, isPending: true))
    let result: CfToast
    do { result = success(try await operation()) } catch { result = failure(error) }
    let isVisible = update(id) {
      $0.title = result.title
      $0.description = result.description
      $0.tone = result.tone
      $0.action = result.action
      $0.duration = result.duration
      $0.isPending = result.isPending
    }
    if !isVisible { show(result) }
  }

  private func announce(_ toast: CfToast) {
    var text = AttributedString(
      [toast.title, toast.description].compactMap { $0.map { String(localized: $0) } }.joined(separator: ". ")
    )
    text.accessibilitySpeechAnnouncementPriority = toast.tone == .danger ? .high : .default
    AccessibilityNotification.Announcement(text).post()
  }
}
