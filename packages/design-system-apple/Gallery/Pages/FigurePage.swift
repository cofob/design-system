import CofobDesign
import SwiftUI

struct FigurePage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfFigure("The ridge at sunset.") {
          CfResponsiveImage(SampleImage.ridge, label: "A dark ridge under an orange sky")
        }
      }
      Example("Number and credit") {
        CfFigure("The lake in July.", number: "1", credit: "Photo: Ada Lovelace") {
          CfResponsiveImage(SampleImage.day, label: "A lake between two hills")
        }
      }
      Example("Label and caption position") {
        CfFigure("Start the server.", label: "Listing", number: "2a", captionEdge: .top) {
          CfCode("npm start")
        }
      }
    }
  }
}
