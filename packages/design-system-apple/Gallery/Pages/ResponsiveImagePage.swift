import CofobDesign
import SwiftUI

struct ResponsiveImagePage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfResponsiveImage(SampleImage.day, label: "A lake between two hills")
      }
      Example("With a caption") {
        CfResponsiveImage(
          SampleImage.ridge, label: "A ridge at sunset", caption: "The ridge from the south.")
      }
      Example("Dark theme image") {
        CfResponsiveImage(SampleImage.day, dark: SampleImage.night, label: "The lake")
      }
      Example("Aspect ratio and fit") {
        CfGrid(columns: 2, minColumnWidth: 140) {
          CfResponsiveImage(
            url: SampleImage.fox, size: CGSize(width: 192, height: 192), label: "A fox", caption: "Fill",
            aspectRatio: 16 / 9)
          CfResponsiveImage(
            url: SampleImage.fox, size: CGSize(width: 192, height: 192), label: "A fox", caption: "Fit",
            aspectRatio: 16 / 9, contentMode: .fit)
        }
      }
    }
  }
}
