import SwiftUI

extension EnvironmentValues {
  /// The error that the form around a control has for it.
  @Entry var cfFormError: LocalizedStringResource?
  /// A field or a group around the control shows an error.
  @Entry var cfIsInvalid = false
}

/// The error of a control: its own one, or the one that `CfForm` has for it. Each control that shows an error
/// uses it. The projected value is `true` if the control needs the look of an error.
@propertyWrapper
struct CfFieldError: DynamicProperty {
  private let own: LocalizedStringResource?
  @Environment(\.cfFormError) private var formError
  @Environment(\.cfIsInvalid) private var isInvalid

  init(_ own: LocalizedStringResource?) { self.own = own }

  var wrappedValue: LocalizedStringResource? { own ?? formError }
  var projectedValue: Bool { wrappedValue != nil || isInvalid }
}
