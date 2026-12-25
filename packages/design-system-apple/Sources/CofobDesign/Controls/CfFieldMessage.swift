import SwiftUI

/// The hint or the error of a control. The control reads it as its own hint.
struct CfFieldMessage: View {
  let text: LocalizedStringResource
  let isError: Bool

  init(_ text: LocalizedStringResource, isError: Bool) {
    self.text = text
    self.isError = isError
  }

  var body: some View {
    Text(text)
      .cfFont(\.fontSm)
      .foregroundStyle(.cf(isError ? \.danger : \.textMuted))
      .fixedSize(horizontal: false, vertical: true)
  }
}
