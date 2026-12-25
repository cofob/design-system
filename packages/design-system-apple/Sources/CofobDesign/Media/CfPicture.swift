import SwiftUI

/// A picture of the app or from the network.
public enum CfPicture: Sendable {
  case image(Image)
  case url(URL?)
}

/// A picture that a person sees in a part of another component. A picture that does not load gets a symbol.
struct PictureView: View {
  let picture: CfPicture
  let contentMode: ContentMode
  var showsProgress = false

  var body: some View {
    switch picture {
    case .image(let image): fitted(image)
    case .url(let url):
      AsyncImage(url: url) { phase in
        if let image = phase.image {
          fitted(image)
        } else if phase.error != nil {
          Image(systemName: "photo").cfFont(\.fontLg).foregroundStyle(.cf(\.textMuted))
        } else if showsProgress {
          ProgressView().progressViewStyle(.cfSpinner(size: .lg))
        } else {
          Color.clear
        }
      }
    }
  }

  private func fitted(_ image: Image) -> some View {
    image.resizable().aspectRatio(contentMode: contentMode)
  }
}
