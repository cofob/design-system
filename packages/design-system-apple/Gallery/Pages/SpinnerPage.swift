import CofobDesign
import SwiftUI

struct SpinnerPage: View {
  @State private var isLoading = false

  var body: some View {
    Examples {
      Example("Basic") {
        ProgressView("Loading comments").progressViewStyle(.cfSpinner())
      }
      Example("Sizes") {
        CfInline {
          ProgressView("Loading").progressViewStyle(.cfSpinner(size: .sm))
          ProgressView("Loading").progressViewStyle(.cfSpinner(size: .md))
          ProgressView("Loading").progressViewStyle(.cfSpinner(size: .lg))
        }
      }
      Example("With visible text") {
        CfInline(gap: .sm) {
          ProgressView().progressViewStyle(.cfSpinner(size: .sm)).accessibilityHidden(true)
          Text("Saving").cfText()
        }
      }
      Example("Loading content") {
        VStack(alignment: .leading, spacing: 16) {
          Button("Refresh") {
            isLoading = true
            Task {
              try? await Task.sleep(for: .seconds(2))
              isLoading = false
            }
          }
          .buttonStyle(.cf())
          if isLoading {
            ProgressView("Loading the total").progressViewStyle(.cfSpinner())
          } else {
            Text("Total: 214 notes").cfText()
          }
        }
      }
    }
  }
}
