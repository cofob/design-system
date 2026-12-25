import SwiftUI

/// Fields that a person sends together. The form shows the errors at the fields.
///
/// Give each field its name with `cfFormField(_:value:)`. Enter in a text field also submits the form.
///
/// ```swift
/// CfForm(errors: errors, onSubmit: save) { submit in
///   CfTextField("Address", text: $address).cfFormField("address", value: address)
///   Button("Save", action: submit).buttonStyle(.cf())
/// }
/// ```
public struct CfForm<Content: View>: View {
  let errors: [String: LocalizedStringResource]
  let summary: LocalizedStringResource?
  let pending: Bool
  let onSubmit: () -> Void
  let content: (@escaping () -> Void) -> Content

  @Environment(\.cfMetrics) private var metrics
  @State private var model = CfFormModel()
  @State private var submission = 0

  /// - Parameters:
  ///   - errors: Messages by the name of the field. After a submit the first field with an error gets the focus.
  ///   - summary: The title of a list of all errors above the fields. Without it, the form has no list.
  ///   - pending: Ignores another submit.
  public init(
    errors: [String: LocalizedStringResource] = [:], summary: LocalizedStringResource? = nil,
    pending: Bool = false, onSubmit: @escaping () -> Void,
    @ViewBuilder content: @escaping (_ submit: @escaping () -> Void) -> Content
  ) {
    self.errors = errors
    self.summary = summary
    self.pending = pending
    self.onSubmit = onSubmit
    self.content = content
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: metrics.space4) {
      if let summary, !model.visibleNames.isEmpty { CfFormSummary(title: summary, model: model) }
      content(submit)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .onSubmit(of: .text, submit)
    .environment(model)
    .onPreferenceChange(CfFormNames.self) { names in
      MainActor.assumeIsolated { model.names = names }
    }
    // A form in this form has its own names.
    .transformPreference(CfFormNames.self) { $0 = [] }
    .onChange(of: errors, initial: true) { model.show(errors) }
    .onChange(of: Submission(number: submission, isPending: pending)) {
      guard !pending, submission > model.finished else { return }
      model.finished = submission
      model.show(errors)
      if let name = model.visibleNames.first { model.focus(name) }
    }
  }

  private struct Submission: Equatable {
    let number: Int
    let isPending: Bool
  }

  private func submit() {
    guard !pending else { return }
    submission += 1
    onSubmit()
  }
}

extension View {
  /// Connects a field to the `CfForm` around it.
  ///
  /// - Parameters:
  ///   - name: The name of the field in the errors of the form.
  ///   - value: The error disappears when this value changes.
  public func cfFormField(_ name: String, value: some Equatable) -> some View {
    modifier(CfFormField(name: name, value: value))
  }
}

@MainActor @Observable
final class CfFormModel {
  /// The names of the fields from top to bottom.
  var names: [String] = []
  /// The number of the last submit that has its errors.
  @ObservationIgnored var finished = 0
  private(set) var errors: [String: LocalizedStringResource] = [:]
  private(set) var request: Request?

  struct Request: Equatable {
    let name: String
    let number: Int
  }

  /// The names with an error from top to bottom. The ones without a field are last.
  var visibleNames: [String] {
    names.filter { errors[$0] != nil } + errors.keys.filter { !names.contains($0) }.sorted()
  }

  func show(_ errors: [String: LocalizedStringResource]) {
    if errors != self.errors { self.errors = errors }
  }

  func dismiss(_ name: String) {
    if errors[name] != nil { errors[name] = nil }
  }

  func focus(_ name: String) { request = Request(name: name, number: (request?.number ?? 0) + 1) }
}

private struct CfFormNames: PreferenceKey {
  static let defaultValue: [String] = []
  static func reduce(value: inout [String], nextValue: () -> [String]) { value += nextValue() }
}

private struct CfFormField<Value: Equatable>: ViewModifier {
  let name: String
  let value: Value

  @Environment(CfFormModel.self) private var form: CfFormModel?
  @FocusState private var isFocused: Bool
  @AccessibilityFocusState private var isRead: Bool

  func body(content: Content) -> some View {
    content
      .focused($isFocused)
      .accessibilityFocused($isRead)
      .environment(\.cfFormError, form?.errors[name])
      .preference(key: CfFormNames.self, value: [name])
      .onChange(of: value) { form?.dismiss(name) }
      .onChange(of: form?.request) { _, request in
        guard request?.name == name else { return }
        isFocused = true
        isRead = true
      }
  }
}

private struct CfFormSummary: View {
  let title: LocalizedStringResource
  let model: CfFormModel

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusLg)
    VStack(alignment: .leading, spacing: metrics.space1) {
      Text(title).cfFont(\.fontMd, weight: .semibold).accessibilityAddTraits(.isHeader)
      ForEach(model.visibleNames, id: \.self) { name in
        if let error = model.errors[name] {
          Button {
            model.focus(name)
          } label: {
            Text(error).underline().multilineTextAlignment(.leading)
          }
          .buttonStyle(.cfLink(quiet: true))
        }
      }
    }
    .foregroundStyle(.cf(\.danger))
    .padding(.horizontal, metrics.space4)
    .padding(.vertical, metrics.space3)
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(.cf(\.dangerSurface), in: shape)
    .overlay { shape.strokeBorder(.cf(\.dangerBorder)) }
    .accessibilityElement(children: .contain)
    .accessibilityLabel(Text(title))
  }
}
