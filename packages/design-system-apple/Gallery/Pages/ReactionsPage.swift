import CofobDesign
import SwiftUI

struct ReactionsPage: View {
  @State private var items = [
    CfReaction(
      "thumbs-up", "Thumbs up", .text("👍"), count: 3, isSelected: true, people: "Ada, Noor, and you"),
    CfReaction("party", "Party", .text("🎉"), count: 1, people: "Ada"),
  ]
  @State private var chosen: [CfEmojiPickerItem] = []
  @State private var isOpen = false

  private let emoji = CfEmojiPickerGroup(
    "emoji", "Emoji",
    [
      CfEmojiPickerItem("thumbs-up", "Thumbs up", .text("👍")),
      CfEmojiPickerItem("eyes", "Eyes", .text("👀")),
      CfEmojiPickerItem("party", "Party", .text("🎉")),
    ])

  var body: some View {
    Examples {
      Example("Basic") {
        CfReactions(items) { id in
          guard let index = items.firstIndex(where: { $0.id == id }) else { return }
          items[index].count += items[index].isSelected ? -1 : 1
          items[index].isSelected.toggle()
        }
      }
      Example("Read-only") {
        CfReactions(
          [CfReaction("heart", "Heart", .text("❤️"), count: 12)], label: "Reactions to the photo")
      }
      Example("Add a reaction") {
        CfReactions(
          chosen.map { CfReaction($0.id, $0.label, $0.emoji, count: 1, isSelected: true) },
          label: "Reactions to the plan"
        ) { id in
          chosen.removeAll { $0.id == id }
        } trailing: {
          Button("Add a reaction", systemImage: "face.smiling") { isOpen = true }
            .buttonStyle(.cfIcon(.ghost, size: .xs))
            .popover(isPresented: $isOpen) {
              CfEmojiPicker([emoji]) { item in
                isOpen = false
                if !chosen.contains(item) { chosen.append(item) }
              }
              .frame(width: 280)
              .cfPopoverContent()
            }
        }
      }
    }
  }
}
