import CofobDesign
import SwiftUI

struct CardPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfCard { Text("4.2 GB of 10 GB used.") }
      }
      Example("Variants") {
        CfGrid(columns: 3, minColumnWidth: 160) {
          CfCard(variant: .default) { Text("Default") }
          CfCard(variant: .elevated) { Text("Elevated") }
          CfCard(variant: .outlined) { Text("Outlined") }
        }
      }
      Example("Padding") {
        CfGrid(columns: 4, minColumnWidth: 128) {
          CfCard(padding: .none) { Text("None") }
          CfCard(padding: .sm) { Text("Small") }
          CfCard(padding: .md) { Text("Medium") }
          CfCard(padding: .lg) { Text("Large") }
        }
      }
      Example("Link") {
        CfCard(destination: .example.appending(path: "reports")) {
          VStack(alignment: .leading, spacing: 4) {
            Text("Reports").cfHeading(.h3, size: .sm)
            Text("Open the weekly summary.")
          }
        }
      }
      Example("Header and footer") {
        CfCard {
          Text("4.2 GB of 10 GB used.")
        } header: {
          Text("Storage").cfHeading(.h3, size: .sm)
        } footer: {
          Button("Upgrade") {}.buttonStyle(.cf(size: .sm))
        }
      }
      Example("With a name") {
        CfCard("Release notes") {
          VStack(alignment: .leading, spacing: 4) {
            Text("Release notes").cfHeading(.h3, size: .sm)
            Text("Version 2.0 adds a table component.")
          }
        }
      }
    }
  }
}
