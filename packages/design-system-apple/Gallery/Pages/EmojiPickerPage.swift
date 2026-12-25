import CofobDesign
import SwiftUI

struct EmojiPickerPage: View {
  @State private var chosen = ""

  private let groups = [
    CfEmojiPickerGroup(
      "people", "People",
      [
        CfEmojiPickerItem("smile", "Smile", .text("🙂"), keywords: "happy"),
        CfEmojiPickerItem("laugh", "Laugh", .text("😄"), keywords: "happy joke"),
        CfEmojiPickerItem("thumbs-up", "Thumbs up", .text("👍"), keywords: "yes ok"),
      ]),
    CfEmojiPickerGroup(
      "nature", "Nature",
      [
        CfEmojiPickerItem("tree", "Tree", .text("🌳"), keywords: "forest"),
        CfEmojiPickerItem("sun", "Sun", .text("☀️"), keywords: "weather"),
      ]),
  ]

  var body: some View {
    Examples {
      Example("Basic") {
        CfEmojiPicker(groups) { chosen = $0.label }
        if !chosen.isEmpty { Text(chosen).cfText() }
      }
      Example("Stickers") {
        CfEmojiPicker(
          [
            CfEmojiPickerGroup(
              "hearts", "Hearts", [CfEmojiPickerItem("heart", "Red heart", .picture(SampleImage.heart))],
              source: Link("Source", destination: .example))
          ], size: .lg, searchLabel: "Search stickers", emptyLabel: "No stickers found"
        ) { _ in }
      }
    }
  }
}
