import CofobDesign
import SwiftUI

struct MediaGridPage: View {
  @State private var album = "none"

  var body: some View {
    Examples {
      Example("Basic") {
        CfMediaGrid {
          CfMediaGridItem(.image(SampleImage.ridge), label: "A ridge at sunset")
          CfMediaGridItem(.image(SampleImage.day), label: "A lake between two hills")
        }
      }
      Example("With captions") {
        CfMediaGrid {
          CfMediaGridItem(.image(SampleImage.forest), label: "Green trees", caption: "Summer")
          CfMediaGridItem(.image(SampleImage.ridge), label: "An orange sky", caption: "Autumn")
        }
      }
      Example("With links") {
        CfMediaGrid {
          CfMediaGridItem(.image(SampleImage.day), label: "Lakes") { album = "Lakes" }
          CfMediaGridItem(.image(SampleImage.forest), label: "Forests") { album = "Forests" }
        }
        Text("Album: \(album)").cfText()
      }
      Example("Tiles") {
        CfMediaGrid(.tiles()) {
          CfMediaGridItem(label: "Orange") { tile(red: 0.99, green: 0.73, blue: 0.45, label: "Orange") }
          CfMediaGridItem(label: "Green") { tile(red: 0.53, green: 0.94, blue: 0.67, label: "Green") }
          CfMediaGridItem(label: "Blue") { tile(red: 0.49, green: 0.83, blue: 0.99, label: "Blue") }
          CfMediaGridItem(label: "Purple") { tile(red: 0.85, green: 0.71, blue: 1, label: "Purple") }
          CfMediaGridItem(label: "Red") { tile(red: 0.99, green: 0.65, blue: 0.65, label: "Red") }
        }
      }
    }
  }

  private func tile(red: Double, green: Double, blue: Double, label: LocalizedStringKey) -> some View {
    Color(red: red, green: green, blue: blue).accessibilityElement().accessibilityLabel(label)
      .accessibilityAddTraits(.isImage)
  }
}
