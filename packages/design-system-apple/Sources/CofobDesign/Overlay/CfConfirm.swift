import SwiftUI

extension View {
  /// Asks a question with two answers in the stock alert.
  ///
  /// ```swift
  /// Button("Delete project") { isAsking = true }
  ///   .cfConfirm(
  ///     "Delete this project?", isPresented: $isAsking, confirm: "Delete project", role: .destructive
  ///   ) { try await delete() }
  /// ```
  ///
  /// After an error, the question opens again with the text of the error.
  ///
  /// - Parameters:
  ///   - cancel: The other answer. By default it is Cancel.
  ///   - role: `.destructive` for an action that a person cannot undo.
  ///   - isRunning: True until the action ends. Use it for the `loading` state of the button, because the alert closes
  ///     at once.
  public func cfConfirm(
    _ title: LocalizedStringResource, isPresented: Binding<Bool>, confirm: LocalizedStringResource,
    cancel: LocalizedStringResource? = nil, role: ButtonRole? = nil, message: LocalizedStringResource? = nil,
    isRunning: Binding<Bool>? = nil, action: @escaping @MainActor () async throws -> Void = {}
  ) -> some View {
    modifier(
      CfConfirm(
        title: title, isPresented: isPresented, confirm: confirm, cancel: cancel, role: role,
        message: message,
        isRunning: isRunning, action: action))
  }

  /// Lets the views inside ask with `@Environment(\.cfConfirm)`. Use it one time in each window.
  public func cfConfirmations() -> some View { modifier(CfConfirmations()) }
}

private struct CfConfirm: ViewModifier {
  let title: LocalizedStringResource
  @Binding var isPresented: Bool
  let confirm: LocalizedStringResource
  let cancel: LocalizedStringResource?
  let role: ButtonRole?
  let message: LocalizedStringResource?
  let isRunning: Binding<Bool>?
  let action: @MainActor () async throws -> Void

  @State private var error: String?
  @State private var opensAgain = false

  func body(content: Content) -> some View {
    content.alert(Text(title), isPresented: $isPresented) {
      Button(role: role, action: run) { Text(confirm) }
      Button(role: .cancel) {
        error = nil
      } label: {
        cancel.map { Text($0) } ?? Text("Cancel", bundle: .module)
      }
    } message: {
      if let error { Text(error) } else if let message { Text(message) }
    }
    .onChange(of: isPresented, openAgain)
    .onChange(of: opensAgain, openAgain)
  }

  /// The view must first see that the alert is closed. Without that, two changes at once are no change.
  private func openAgain() {
    guard opensAgain, !isPresented else { return }
    opensAgain = false
    Task {
      try? await Task.sleep(for: CfPlatform.alertClosingTime)
      isPresented = true
    }
  }

  private func run() {
    isRunning?.wrappedValue = true
    Task {
      do {
        try await action()
        error = nil
      } catch {
        self.error = error.localizedDescription
        opensAgain = true
      }
      isRunning?.wrappedValue = false
    }
  }
}

/// Asks from code. It needs `cfConfirmations()` around the view.
///
/// ```swift
/// @Environment(\.cfConfirm) private var confirm
/// …
/// if await confirm("Discard the draft?", confirm: "Discard", role: .destructive) { discard() }
/// ```
@MainActor
public struct CfConfirmAction {
  fileprivate struct Request {
    let title: LocalizedStringResource
    let confirm: LocalizedStringResource
    let cancel: LocalizedStringResource?
    let role: ButtonRole?
    let message: LocalizedStringResource?
    let answer: CheckedContinuation<Bool, Never>
  }

  fileprivate let request: Binding<Request?>?

  /// Returns false without `cfConfirmations()`, or while another question is open.
  public func callAsFunction(
    _ title: LocalizedStringResource, confirm: LocalizedStringResource,
    cancel: LocalizedStringResource? = nil,
    role: ButtonRole? = nil, message: LocalizedStringResource? = nil
  ) async -> Bool {
    guard let request, request.wrappedValue == nil else {
      assert(request != nil, "Add cfConfirmations() around the content of the window.")
      return false
    }
    return await withCheckedContinuation {
      request.wrappedValue = Request(
        title: title, confirm: confirm, cancel: cancel, role: role, message: message, answer: $0)
    }
  }
}

extension EnvironmentValues {
  @Entry fileprivate var cfConfirmRequest: Binding<CfConfirmAction.Request?>?

  @MainActor public var cfConfirm: CfConfirmAction { CfConfirmAction(request: cfConfirmRequest) }
}

private struct CfConfirmations: ViewModifier {
  @State private var request: CfConfirmAction.Request?

  func body(content: Content) -> some View {
    content
      .environment(\.cfConfirmRequest, $request)
      .alert(
        request.map { Text($0.title) } ?? Text(verbatim: ""),
        isPresented: Binding {
          request != nil
        } set: {
          if !$0 { finish(false) }
        }, presenting: request
      ) { request in
        Button(role: request.role) {
          finish(true)
        } label: {
          Text(request.confirm)
        }
        Button(role: .cancel) {
          finish(false)
        } label: {
          request.cancel.map { Text($0) } ?? Text("Cancel", bundle: .module)
        }
      } message: { request in
        if let message = request.message { Text(message) }
      }
  }

  private func finish(_ answer: Bool) {
    guard let request else { return }
    self.request = nil
    request.answer.resume(returning: answer)
  }
}
