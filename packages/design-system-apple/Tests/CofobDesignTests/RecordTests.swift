import Foundation
import SwiftUI
import Testing

@testable import CofobDesign

struct RecordTests {
  // MARK: Calendar

  private func days(_ month: String, locale: String = "en_US", first: Locale.Weekday? = nil) throws
    -> CfCalendarDays
  {
    CfCalendarDays(
      month: try date(month), locale: Locale(identifier: locale), timeZone: .gmt, firstDayOfWeek: first)
  }

  private func date(_ text: String) throws -> Date { try Date("\(text)T00:00:00Z", strategy: .iso8601) }

  @Test func putsDaysInWeeks() throws {
    let july = try days("2026-07-14")
    #expect(july.weeks.count == 5)
    #expect(july.weeks[0].map { $0.map(july.number) } == [nil, nil, nil, "1", "2", "3", "4"])
    #expect(july.weeks[4].last! == nil)
    // 28 days that start on the first day of the week.
    #expect(try days("2027-02-01", first: .monday).weeks.count == 4)
  }

  @Test func followsTheLanguage() throws {
    #expect(try days("2026-07-14").weekDays.map(\.short).first == "Sun")
    #expect(try days("2026-07-14", locale: "de_DE").weekDays.map(\.name).first == "Montag")
    #expect(try days("2026-07-14", locale: "de_DE").title == "Juli 2026")
    #expect(try days("2026-07-14", locale: "de_DE", first: .sunday).weekDays.map(\.name).first == "Sonntag")
  }

  @Test(
    arguments: [
      (.leftArrow, [], "2026-07-13"), (.rightArrow, [], "2026-07-15"),
      (.upArrow, [], "2026-07-07"), (.downArrow, [], "2026-07-21"), (.home, [], "2026-07-12"),
      (.end, [], "2026-07-18"), (.pageUp, [], "2026-06-14"), (.pageDown, [], "2026-08-14"),
      (.pageUp, .shift, "2025-07-14"), (.pageDown, .shift, "2027-07-14"),
    ] as [(KeyEquivalent, EventModifiers, String)])
  func movesThroughDays(_ key: KeyEquivalent, _ modifiers: EventModifiers, _ day: String) throws {
    let july = try days("2026-07-14")
    let start = try date("2026-07-14")
    #expect(july.day(after: key, with: modifiers, from: start, isRightToLeft: false) == (try date(day)))
  }

  @Test func turnsTheArrowsForRightToLeft() throws {
    let start = try date("2026-07-14")
    #expect(
      try days("2026-07-14").day(after: .leftArrow, with: [], from: start, isRightToLeft: true)
        == (try date("2026-07-15")))
  }

  // MARK: Board

  private struct Card: Identifiable { let id: String }

  private func board(_ columns: [String]) -> [CfBoardColumn<Card>] {
    columns.enumerated().map { index, cards in
      CfBoardColumn("Column", id: "\(index)", items: cards.map { Card(id: String($0)) })
    }
  }

  private func text(_ columns: [CfBoardColumn<Card>]) -> [String] {
    columns.map { $0.items.map(\.id).joined() }
  }

  @Test func movesCards() {
    let columns = board(["abc", "d", ""])
    #expect(
      text(cfMoveBoardItems(columns, CfBoardMove(id: "a", column: "1", before: "d"))) == ["bc", "ad", ""])
    #expect(text(cfMoveBoardItems(columns, CfBoardMove(id: "a", column: "2"))) == ["bc", "d", "a"])
    #expect(
      text(cfMoveBoardItems(columns, CfBoardMove(id: "a", column: "0", before: "c"))) == ["bac", "d", ""])
  }

  @Test(arguments: [
    CfBoardMove(id: "x", column: "1"), CfBoardMove(id: "a", column: "9"),
    CfBoardMove(id: "a", column: "0", before: "a"),
  ])
  func ignoresWrongMoves(_ move: CfBoardMove<String>) {
    #expect(text(cfMoveBoardItems(board(["ab", ""]), move)) == ["ab", ""])
  }

  @Test func findsTheNextPlace() {
    let columns = board(["abc", "d"])
    #expect(columns.move("a", .up) == nil)
    #expect(columns.move("c", .down) == nil)
    #expect(columns.move("a", .previous) == nil)
    #expect(columns.move("d", .next) == nil)
    #expect(columns.move("b", .up) == CfBoardMove(id: "b", column: "0", before: "a"))
    #expect(columns.move("a", .down) == CfBoardMove(id: "a", column: "0", before: "c"))
    #expect(columns.move("b", .down) == CfBoardMove(id: "b", column: "0"))
    #expect(columns.move("a", .next) == CfBoardMove(id: "a", column: "1", before: "d"))
  }

  // MARK: Table of contents

  @Test func findsTheSectionThatAPersonReads() {
    let scroll = CfSectionScroll(offset: 100, height: 200, end: 300)
    #expect(scroll.activeSection(tops: ["a": -80, "b": 40, "c": 90]) == "b")
    #expect(scroll.activeSection(tops: ["a": 90]) == nil)
    // The last section is too short to come to the top.
    let end = CfSectionScroll(offset: 300, height: 200, end: 300)
    #expect(end.activeSection(tops: ["a": -80, "b": 40, "c": 90]) == "c")
    // A page that does not scroll has no last section.
    let short = CfSectionScroll(offset: 0, height: 200, end: 0)
    #expect(short.activeSection(tops: ["a": 100, "b": 150]) == nil)
  }

  @Test func listsSubsections() {
    let items = [
      CfTableOfContentsItem("A", id: "a", children: [CfTableOfContentsItem("B", id: "b")]),
      CfTableOfContentsItem("C", id: "c"),
    ]
    #expect(CfTableOfContents.rows(of: items).map { "\($0.item.id)\($0.level)" } == ["a0", "b1", "c0"])
  }
}
