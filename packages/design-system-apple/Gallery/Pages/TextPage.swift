import CofobDesign
import SwiftUI

struct TextPage: View {
  private let summary = """
    The new version starts faster, keeps the scroll position, and shows the date of each change. It also reads old \
    configuration files, so you do not have to change them. Restart the server after the update.
    """

  var body: some View {
    Examples {
      Example("Basic") {
        Text("The menu keeps keyboard focus.").cfText()
      }
      Example("Sizes") {
        VStack(alignment: .leading, spacing: 8) {
          Text("Small").cfText(.sm)
          Text("Medium").cfText(.md)
          Text("Large").cfText(.lg)
        }
      }
      Example("Tones") {
        VStack(alignment: .leading, spacing: 8) {
          Text("Default").cfText()
          Text("Muted").cfText(tone: .muted)
          Text("Subtle").cfText(tone: .subtle)
        }
      }
      Example("Number of lines") {
        VStack(alignment: .leading, spacing: 16) {
          Text(summary).lineLimit(1)
          Text(summary).lineLimit(2)
          Text(summary).lineLimit(3)
        }
        .cfText()
        .frame(maxWidth: 384, alignment: .leading)
      }
      Example("In a row") {
        CfInline(gap: .sm, align: .baseline) {
          Text("Version 2.1").cfText()
          Text("20 July 2026").cfText(.sm, tone: .muted)
        }
      }
    }
  }
}
