import CofobDesign
import SwiftUI

struct PostCardPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfPostCard(
          CfPost(
            title: "How to set up WireGuard",
            description: "Install the server, add a client, and check the connection.")
        ) {}
      }
      Example("Image, dates and tags") {
        CfPostCard(
          CfPost(
            title: "Photos from Lake Bled", published: "19 July 2026", updated: "21 July 2026",
            readingTime: "4 min read", tags: ["travel", "photos"],
            image: CfResponsiveImage(SampleImage.day, label: nil))
        ) {}
      }
      Example("In a list") {
        VStack(alignment: .leading, spacing: 16) {
          Text("Recent posts").cfHeading(.h2, size: .lg)
          CfPostCard(CfPost(title: "How I test backups", published: "2 July 2026")) {}
          CfPostCard(CfPost(title: "How to subset a font", published: "8 June 2026")) {}
        }
        .cfContainer(.narrow)
      }
    }
  }
}

struct LatestPostCardPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfLatestPostCard(
          CfPost(
            title: "How to set up WireGuard",
            description: "Install the server, add a client, and check the connection.",
            published: "19 July 2026", readingTime: "4 min read")
        ) {}
      }
      Example("With an image") {
        CfLatestPostCard(
          CfPost(
            title: "Photos from Lake Bled", description: "Twelve photos from July.",
            image: CfResponsiveImage(SampleImage.day, label: "A lake between two hills"))
        ) {}
      }
      Example("Eyebrow and heading level") {
        CfLatestPostCard(CfPost(title: "Backup tool 2.0"), eyebrow: "New project") {}
      }
    }
  }
}

struct SearchResultCardPage: View {
  private let titles = ["How I test backups", "How to subset a font"]

  @State private var query = "font"
  @State private var opened: String?

  var body: some View {
    let query = query.trimmingCharacters(in: .whitespaces)
    Examples {
      Example("Basic") {
        CfSearchResultCard(
          CfPost(
            title: "How to set up WireGuard",
            description: "Install the server, add a client, and check the connection."), query: "server"
        ) {}
      }
      Example("Dates and tags") {
        CfSearchResultCard(
          CfPost(
            title: "CSS cascade layers", published: "19 July 2026", readingTime: "6 min read",
            tags: ["css", "layout"]), query: "css"
        ) {}
      }
      Example("With a search field") {
        VStack(alignment: .leading, spacing: 16) {
          CfSearchField("Search", text: $query)
          ForEach(titles.filter { query.isEmpty || $0.localizedCaseInsensitiveContains(query) }, id: \.self) {
            title in
            CfSearchResultCard(CfPost(title: title), query: query) { opened = title }
          }
          Text(opened.map { "Opened: \($0)" } ?? "Nothing opened").cfText(.sm, tone: .muted)
        }
        .cfContainer(.narrow)
      }
    }
  }
}
