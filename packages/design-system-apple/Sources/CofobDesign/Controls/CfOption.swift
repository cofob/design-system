import SwiftUI

/// A choice of a control such as `CfSegmentedControl` or `CfToggleGroup`.
public struct CfOption<Value: Hashable & Sendable>: Identifiable, Sendable {
  public let value: Value
  let label: LocalizedStringResource
  let description: LocalizedStringResource?
  let systemImage: String?
  let help: LocalizedStringResource?
  let isDisabled: Bool

  public var id: Value { value }

  /// - Parameters:
  ///   - description: A second line in a list, such as the one of `CfCombobox`.
  ///   - help: The tooltip. An option that shows only its icon has its label there by default.
  public init(
    _ label: LocalizedStringResource, value: Value, description: LocalizedStringResource? = nil,
    systemImage: String? = nil, help: LocalizedStringResource? = nil, isDisabled: Bool = false
  ) {
    self.label = label
    self.value = value
    self.description = description
    self.systemImage = systemImage
    self.help = help
    self.isDisabled = isDisabled
  }

  @ViewBuilder var content: some View {
    if let systemImage {
      Label {
        Text(label)
      } icon: {
        Image(systemName: systemImage)
      }
    } else {
      Text(label)
    }
  }
}
