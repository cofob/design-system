import CofobDesign
import SwiftUI

struct CodePage: View {
  @State private var copied = 0

  var body: some View {
    Examples {
      Example("Basic") {
        Text("Run \(Text("npm ci").cfCode()) before the build.").cfText()
      }
      Example("Copy with a click") {
        sentence("Run", CfCode("npm ci", copyable: .click), "before the build.")
      }
      Example("Copy button") {
        sentence("Run", CfCode("npm run build"), "before the build.")
      }
      Example("Copy button on hover") {
        VStack(alignment: .leading, spacing: 8) {
          CfCode("relay-01.example.com", copyable: .hover)
          CfCode("SHA256:9f2b6c1d04e7a35c8b1f", copyable: .hover)
        }
      }
      Example("Other text to copy") {
        sentence(
          "The change is in commit",
          CfCode("4f1c2ab", copyValue: "4f1c2ab9d07e35c8b1f6a2d4e90c7b8135fa6e02"), "")
      }
      Example("Copy labels") {
        VStack(alignment: .leading, spacing: 8) {
          CfCode(
            "relay:2.4.0",
            labels: CfCopyLabels(
              copy: "Copy the image name", copied: "Image name copied", error: "Copy it by hand"),
            resetAfter: .seconds(4)
          ) { state in
            if state == .copied { copied += 1 }
          }
          Text("Copied: \(copied)").cfText(tone: .muted)
        }
      }
    }
  }

  private func sentence(_ start: LocalizedStringKey, _ code: CfCode, _ end: LocalizedStringKey) -> some View {
    CfInline(gap: .xs, align: .baseline) {
      Text(start)
      code
      Text(end)
    }
    .cfText()
  }
}
