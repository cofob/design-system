import Foundation
import SwiftUI
import Testing

@testable import CofobDesign

struct ChatRowsTests {
  private var calendar: Calendar {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .gmt
    return calendar
  }

  private func rows(_ messages: [CfChatMessage]) -> [ChatRow] {
    Array(ChatRows(messages: messages, unreadFrom: "b", calendar: calendar))
  }

  @Test func groupsFollowTheAuthorAndTheDay() {
    let day = Date(timeIntervalSince1970: 0)
    let rows = rows([
      CfChatMessage("a", author: "Ada", text: "", date: day),
      CfChatMessage("b", author: "Ada", text: ""),
      CfChatMessage("c", author: "Ada", text: "", date: day.addingTimeInterval(86_400)),
      CfChatMessage("d", author: "Bo", text: ""),
      CfChatMessage("e", author: "Bo", text: "Bo left", variant: .event),
      CfChatMessage("f", author: "Bo", text: ""),
    ])
    #expect(rows.map(\.startsGroup) == [true, false, true, true, true, true])
    #expect(rows.map(\.endsGroup) == [false, true, true, true, true, true])
    #expect(rows.map { $0.day != nil } == [true, false, true, false, false, false])
    #expect(rows.map(\.isUnreadStart) == [false, true, false, false, false, false])
  }
}

struct MarkdownMarkTests {
  private func toggle(_ mark: CfMarkdownMark, _ text: String, _ part: String) throws -> (String, String) {
    var text = text
    let range = try #require(text.range(of: part))
    let selection = mark.toggle(in: &text, range)
    return (text, String(text[selection]))
  }

  @Test func addsAndRemovesMarks() throws {
    #expect(try toggle(.bold, "at eleven.", "eleven") == ("at **eleven**.", "eleven"))
    #expect(try toggle(.bold, "at **eleven**.", "eleven") == ("at eleven.", "eleven"))
    #expect(try toggle(.code, "run `npm ci`", "npm ci") == ("run npm ci", "npm ci"))
  }

  @Test func spacesStayOutside() throws {
    #expect(try toggle(.strikethrough, "at ten now", " ten ") == ("at ~~ten~~ now", "ten"))
  }

  @Test func italicKeepsBold() throws {
    #expect(try toggle(.italic, "**a**", "a") == ("***a***", "a"))
    #expect(try toggle(.italic, "***a***", "a") == ("**a**", "a"))
  }
}

struct SuggestionQueryTests {
  private func query(_ text: String) -> CfSuggestionQuery? {
    CfSuggestionQuery(text, cursor: text.endIndex, signs: ["@", ":"])
  }

  @Test func findsTheWordAtTheCursor() {
    #expect(query("Hello @ad")?.word == "ad")
    #expect(query("@")?.word == "")
    #expect(query(":fi")?.sign == ":")
    #expect(query("me@example") == nil)
    #expect(query("@ada ") == nil)
    #expect(query("") == nil)
  }
}
