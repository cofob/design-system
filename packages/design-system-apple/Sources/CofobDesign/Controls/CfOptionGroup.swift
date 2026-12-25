import SwiftUI

/// Options with a title, for `CfSelect` and `CfCombobox`.
public struct CfOptionGroup<Value: Hashable & Sendable>: Identifiable, Sendable {
  let label: LocalizedStringResource?
  let options: [CfOption<Value>]

  public var id: [Value] { options.map(\.value) }

  public init(_ label: LocalizedStringResource, options: [CfOption<Value>]) {
    self.label = label
    self.options = options
  }

  init(label: LocalizedStringResource? = nil, options: [CfOption<Value>]) {
    self.label = label
    self.options = options
  }
}

/// The rows of a picker with many options, for a sheet or a popover.
struct CfOptionList<Value: Hashable & Sendable>: View {
  let groups: [CfOptionGroup<Value>]
  let selected: (Value) -> Bool
  let pick: (CfOption<Value>) -> Void

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    ForEach(groups) { group in
      Section {
        ForEach(group.options) { option in row(option) }
      } header: {
        if let label = group.label { Text(label).cfFont(\.fontXs, weight: .semibold) }
      }
    }
  }

  private func row(_ option: CfOption<Value>) -> some View {
    let isSelected = selected(option.value)
    return Button {
      pick(option)
    } label: {
      HStack(spacing: metrics.space3) {
        VStack(alignment: .leading, spacing: metrics.space0_5) {
          option.content
            .cfFont(\.fontMd, weight: isSelected ? .semibold : .normal)
            .foregroundStyle(.cf(isSelected ? \.accent : \.text))
          if let description = option.description {
            Text(description).cfFont(\.fontSm).foregroundStyle(.cf(\.textMuted))
          }
        }
        Spacer(minLength: 0)
        if isSelected {
          Image(systemName: "checkmark").foregroundStyle(.cf(\.accent)).accessibilityHidden(true)
        }
      }
      .frame(minHeight: metrics.rowHeightMd)
      .contentShape(.rect)
    }
    .buttonStyle(.plain)
    .disabled(option.isDisabled)
    .opacity(option.isDisabled ? 0.5 : 1)
    .accessibilityAddTraits(isSelected ? .isSelected : [])
    .listRowBackground(Color.clear)
  }
}
