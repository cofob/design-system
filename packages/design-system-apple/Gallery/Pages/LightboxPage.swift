import CofobDesign
import SwiftUI

struct LightboxPage: View {
  @State private var figure: Int?
  @State private var wide: Int?
  @State private var controlled: Int?

  var body: some View {
    Examples {
      Example("Basic") {
        Photos(images: [
          Photo(image: SampleImage.day, label: "Green hills under a blue sky"),
          Photo(image: SampleImage.forest, label: "Fir trees in a row"),
          Photo(image: SampleImage.ridge, label: "A dark ridge under an orange sky"),
        ])
      }
      Example("With captions") {
        Photos(images: [
          Photo(image: SampleImage.forest, label: "Fir trees in a row", caption: "The forest in May"),
          Photo(
            image: SampleImage.ridge, label: "A dark ridge under an orange sky",
            caption: "The ridge at sunset"),
        ])
      }
      Example("In a figure") {
        CfFigure("The ridge at sunset", number: "1") {
          CfMediaGridItem(.image(SampleImage.ridge), label: "A dark ridge under an orange sky") { figure = 0 }
        }
        .cfLightbox(
          [
            CfLightboxImage(
              .image(SampleImage.ridge), label: "A dark ridge under an orange sky",
              caption: "The ridge at sunset")
          ], index: $figure)
      }
      Example("With ResponsiveImage") {
        CfMediaGridItem(label: "Green hills under a blue sky") {
          wide = 0
        } content: {
          CfResponsiveImage(SampleImage.day, label: "Green hills under a blue sky", aspectRatio: 3)
        }
        .cfLightbox(
          [CfLightboxImage(.image(SampleImage.day), label: "Green hills under a blue sky")], index: $wide)
      }
      Example("Controlled") {
        Button("View photos") { controlled = 0 }.buttonStyle(.cf(.secondary))
        Text("Open image: \(controlled.map { "\($0 + 1)" } ?? "none")").cfText()
          .cfLightbox(
            [
              CfLightboxImage(.image(SampleImage.ridge), label: "A dark ridge under an orange sky"),
              CfLightboxImage(.image(SampleImage.day), label: "Green hills under a blue sky"),
            ], index: $controlled)
      }
      Example("Labels") {
        Photos(
          images: [
            Photo(image: SampleImage.day, label: "Grüne Hügel"),
            Photo(image: SampleImage.forest, label: "Tannen"),
          ],
          labels: CfLightboxLabels(
            title: "Bildansicht", close: "Schließen", previous: "Vorheriges Bild", next: "Nächstes Bild"))
      }
    }
  }
}

private struct Photo {
  let image: Image
  let label: String
  var caption: String?
}

/// Small pictures that open the large ones.
private struct Photos: View {
  let images: [Photo]
  var labels = CfLightboxLabels()

  @State private var index: Int?

  var body: some View {
    CfMediaGrid {
      ForEach(images.indices, id: \.self) { number in
        let photo = images[number]
        CfMediaGridItem(.image(photo.image), label: photo.label, caption: photo.caption) { index = number }
      }
    }
    .cfLightbox(
      images.map { CfLightboxImage(.image($0.image), label: $0.label, caption: $0.caption) }, index: $index,
      labels: labels)
  }
}
