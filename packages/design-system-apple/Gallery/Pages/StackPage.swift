import CofobDesign
import SwiftUI

/// A stack is a `VStack`. Its spacing comes from the metrics, so it follows the density.
struct StackPage: View {
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    Examples {
      Example("Basic") {
        VStack(spacing: metrics.space4) {
          Box("Draft the note", padding: 16)
          Box("Check the links", padding: 16)
          Box("Publish", padding: 16)
        }
      }
      Example("Gap") {
        HStack(alignment: .top, spacing: metrics.space6) {
          VStack(spacing: 0) { boxes("None") }
          VStack(spacing: metrics.space1) { boxes("4 pt") }
          VStack(spacing: metrics.space2) { boxes("8 pt") }
          VStack(spacing: metrics.space4) { boxes("16 pt") }
          VStack(spacing: metrics.space8) { boxes("32 pt") }
        }
      }
      Example("Alignment") {
        HStack(alignment: .top, spacing: metrics.space4) {
          VStack(alignment: .leading) { boxes("Start").fixedSize() }.frame(
            maxWidth: .infinity, alignment: .leading)
          VStack { boxes("Center").fixedSize() }.frame(maxWidth: .infinity)
          VStack(alignment: .trailing) { boxes("End").fixedSize() }.frame(
            maxWidth: .infinity, alignment: .trailing)
          VStack { boxes("Stretch") }
        }
      }
      Example("List") {
        VStack(alignment: .leading, spacing: metrics.space2) {
          Text("Read the contract")
          Text("Sign the contract")
          Text("Send the contract")
        }
      }
    }
  }

  @ViewBuilder private func boxes(_ title: LocalizedStringKey) -> some View {
    Box(title, padding: 12)
    Box("Short", padding: 12)
  }
}
