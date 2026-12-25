import CofobDesign
import SwiftUI

struct LinkPreviewPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfLinkPreview(
          "Ten short walks", url: .example,
          description: "Routes of one to two hours that start at a station.", site: "walks.example")
      }
      Example("Picture") {
        CfLinkPreview("North gate", url: .example, site: "Map", picture: .image(SampleImage.map))
      }
    }
  }
}
