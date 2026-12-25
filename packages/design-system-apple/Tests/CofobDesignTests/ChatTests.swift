import Testing

@testable import CofobDesign

struct ChatPartTests {
  private let options = [CfPollOption("a", "A", votes: 1), CfPollOption("b", "B", votes: 2)]

  @Test func pollCountsTheVoteOfThisPerson() {
    #expect(
      CfPollResults(options, selection: ["a"])
        == CfPollResults(
          [
            CfPollOption("a", "A", votes: 2), CfPollOption("b", "B", votes: 2),
          ], selection: []))
    #expect(CfPollResults(options, selection: ["a"]).total == 4)
    #expect(CfPollResults(options, selection: ["a"]).shares == [0.5, 0.5])
  }

  @Test func pollWithoutVotes() {
    #expect(CfPollResults([CfPollOption("a", "A")], selection: []).shares == [0])
  }

  @Test(arguments: [
    ("Route.pdf", "PDF"), ("archive.tar.gz", "GZ"), ("Minutes.docx", "DOCX"), ("README", ""),
    ("note.markdown", ""), ("Dr. Smith", ""), ("end.", ""),
  ]) func attachmentShowsAShortExtension(name: String, type: String) {
    #expect(CfAttachment("1", name: name).type == type)
  }

  @MainActor @Test func emojiSearchUsesAllWords() {
    let groups = [
      CfEmojiPickerGroup(
        "people", "People",
        [
          CfEmojiPickerItem("smile", "Smile", .text("🙂"), keywords: "happy"),
          CfEmojiPickerItem("laugh", "Laugh", .text("😄"), keywords: "happy joke"),
        ]),
      CfEmojiPickerGroup("nature", "Nature", [CfEmojiPickerItem("sun", "Sun", .text("☀️"))]),
    ]
    func ids(_ query: String) -> [String] {
      CfEmojiPicker.filter(groups, by: query).flatMap(\.items).map(\.id)
    }
    #expect(ids("") == ["smile", "laugh", "sun"])
    #expect(ids(" HAPPY ") == ["smile", "laugh"])
    #expect(ids("joke hap") == ["laugh"])
    #expect(ids("rain") == [])
  }
}
