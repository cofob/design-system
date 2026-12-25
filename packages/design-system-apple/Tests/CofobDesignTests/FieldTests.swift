import Foundation
import SwiftUI
import Testing
import UniformTypeIdentifiers

@testable import CofobDesign

struct TimeRulesTests {
  private let calendar = {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .gmt
    return calendar
  }()

  private func time(_ hour: Int, _ minute: Int) -> Date {
    calendar.date(from: DateComponents(year: 2026, month: 8, day: 10, hour: hour, minute: minute))!
  }

  @Test func roundsToTheStep() {
    let rules = CfTimeRules(min: nil, max: nil, step: 15, calendar: calendar)
    #expect(rules.nearest(to: time(9, 7)) == time(9, 0))
    #expect(rules.nearest(to: time(9, 8)) == time(9, 15))
    #expect(rules.nearest(to: time(23, 59)) == time(23, 45))
  }

  @Test func staysInTheRange() {
    let rules = CfTimeRules(min: time(9, 10), max: time(17, 0), step: 15, calendar: calendar)
    #expect(rules.nearest(to: time(3, 0)) == time(9, 15))
    #expect(rules.nearest(to: time(20, 0)) == time(17, 0))
  }
}

struct RowCursorTests {
  private typealias Cursor = CfRowCursor<String>
  private let rows: [CfRowCursor<String>.Row] = [
    .init(id: "a", label: "Mira"), .init(id: "b", label: "Noor"),
    .init(id: "c", label: "Sam", isDisabled: true),
    .init(id: "d", label: "Tariq"), .init(id: "e", label: "Mona"),
  ]

  @Test func selectsOneRow() {
    var cursor = Cursor()
    #expect(cursor.select("b", in: ["a"], rows: rows, multiple: false, toggle: true) == ["b"])
    #expect(cursor.select("c", in: ["a"], rows: rows, multiple: false) == ["a"])
    #expect(cursor.active == "c")
  }

  @Test func togglesAndExtends() {
    var cursor = Cursor()
    #expect(cursor.select("b", in: ["a"], rows: rows, multiple: true, toggle: true) == ["a", "b"])
    #expect(cursor.select("b", in: ["a", "b"], rows: rows, multiple: true, toggle: true) == ["a"])
    #expect(cursor.select("e", in: ["a"], rows: rows, multiple: true, extend: true) == ["b", "d", "e"])
  }

  @Test func movesInsideTheList() {
    var cursor = Cursor()
    #expect(cursor.row(after: 1, in: rows, selection: ["a"]) == "b")
    cursor.active = "e"
    #expect(cursor.row(after: 1, in: rows, selection: ["a"]) == "e")
    #expect(cursor.row(after: -10, in: rows, selection: ["a"]) == "a")
  }

  @Test func findsTypedLetters() {
    var cursor = Cursor()
    let start = Date.now
    #expect(cursor.type("m", at: start, in: rows, selection: ["a"]) == "e")
    #expect(cursor.type("i", at: start + 0.2, in: rows, selection: ["a"]) == "a")
    #expect(cursor.type("s", at: start + 2, in: rows, selection: ["a"]) == nil)
  }
}

struct TagRulesTests {
  private func rules(max: Int? = nil) -> CfTagRules {
    CfTagRules(max: max, validate: { $0 == "bad" ? "Not valid" : nil }, labels: CfTagsLabels())
  }

  @Test func splitsAndSkipsDuplicates() {
    let result = rules().add(" a, b,,a\nc", to: ["b"])
    #expect(result.values == ["b", "a", "c"])
    #expect(result.duplicates == ["b", "a"])
    #expect(result.rest.isEmpty && result.error == nil)
  }

  @Test func keepsRejectedText() {
    #expect(rules().add("a, bad", to: []).rest == "bad")
    let full = rules(max: 1).add("a, b", to: [])
    #expect(full.values == ["a"] && full.rest == "b" && full.error != nil)
  }

  @Test func waitsForAComma() {
    #expect(rules().entry("abc", isPasted: false, to: []) == nil)
    #expect(!CfTagRules.isPaste(from: "Music", to: "Music,Fo"))
    #expect(CfTagRules.isPaste(from: "", to: "abc, d"))
    let typed = rules().entry("abc, d", isPasted: false, to: [])
    #expect(typed?.values == ["abc"] && typed?.rest == "d")
    #expect(rules().entry("abc, d", isPasted: true, to: [])?.values == ["abc", "d"])
  }
}

struct FileRulesTests {
  private func file(_ name: String, bytes: Int = 4) throws -> URL {
    let folder = URL.temporaryDirectory.appending(path: UUID().uuidString)
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    let file = folder.appending(path: name)
    try Data(count: bytes).write(to: file)
    return file
  }

  private func rules(multiple: Bool = true) -> CfFileRules {
    CfFileRules(
      types: [.image, .pdf], multiple: multiple, maxFiles: 2, maxSize: 10, labels: CfFileUploadLabels())
  }

  @Test func checksTypeAndSize() throws {
    #expect(rules().accepts(try file("a.png")))
    #expect(!rules().accepts(try file("a.txt")))
    #expect(!rules().accepts(try file("a.pdf", bytes: 11)))
  }

  @Test func checksTheNumber() throws {
    let files = [try file("a.png"), try file("b.png"), try file("c.png")]
    let several = rules().add(files, to: [])
    #expect(several.files == Array(files.prefix(2)) && several.message != nil)
    let one = rules(multiple: false).add([files[1]], to: [files[0]])
    #expect(one.files == [files[1]] && one.message == nil)
    #expect(rules().add([try file("a.txt")], to: files).files == files)
  }

  @Test func copiesKeepTheName() throws {
    let source = try file("a.png")
    let copy = try CfPickedFile.copy(source)
    #expect(copy != source && copy.lastPathComponent == "a.png")
    #expect(CfFileRules.size(of: copy) == 4)
  }
}

struct HexColorTests {
  @Test func readsText() {
    #expect(CfHexColor("#0EA5E9")?.text == "#0ea5e9")
    #expect(CfHexColor(" abc ")?.text == "#aabbcc")
    #expect(CfHexColor("#12345") == nil)
    #expect(CfHexColor("#gggggg") == nil)
  }

  @Test func keepsTheColor() {
    #expect(CfHexColor(CfHexColor("#7c3aed")!.color, in: EnvironmentValues()).text == "#7c3aed")
  }
}
