import CofobDesign
import SwiftUI

struct PaginationPage: View {
  @State private var blog = 2
  @State private var search = 1
  @State private var archive = 10
  @State private var year = 1
  @State private var german = 2

  var body: some View {
    Examples {
      Example("Basic") {
        CfPagination("Blog pages", page: $blog, totalPages: 3)
      }
      Example("Controlled") {
        VStack(spacing: 8) {
          Text("Page \(search) of 3")
          CfPagination("Search results", page: $search, totalPages: 3)
        }
      }
      Example("Many pages") {
        CfPagination("Archive pages", page: $archive, totalPages: 20, siblingCount: 2)
      }
      Example("Page labels") {
        CfPagination("Years", page: $year, pages: ["2026", "2025", "2024"])
      }
      Example("Translation") {
        CfPagination(
          "Seiten", page: $german, totalPages: 3, previousLabel: "Zurück", nextLabel: "Weiter",
          pageLabel: "Seite")
      }
    }
  }
}

struct PageLinksPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfPageLinks(
          previous: CfPageLink("Installation", destination: .example.appending(path: "install")),
          next: CfPageLink("Backups", destination: .example.appending(path: "backup")))
      }
      Example("Labels") {
        CfPageLinks(
          "More posts",
          previous: CfPageLink(
            "A quiet fan for the server", label: "Newer post", destination: .example.appending(path: "fan")),
          next: CfPageLink(
            "How I replaced a broken disk", label: "Older post", destination: .example.appending(path: "disk")
          ))
      }
      Example("First page") {
        CfPageLinks(
          "Documentation pages",
          next: CfPageLink("Installation", destination: .example.appending(path: "install")))
      }
    }
  }
}
