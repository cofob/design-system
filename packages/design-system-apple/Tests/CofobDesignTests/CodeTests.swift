import Foundation
import Testing

@testable import CofobDesign
@testable import CofobMarkdown

struct CodeTests {
  private func kinds(_ source: String) -> [String] {
    cfTokenizeBash(source).filter { $0.kind != .plain }.map { "\($0.kind) \($0.value)" }
  }

  @Test func bash() {
    #expect(
      kinds("sudo FOO=1 npm run build -- --mode \"production\" | tee log.txt # note") == [
        "command sudo", "variable FOO=1", "command npm", "option --", "option --mode",
        "string \"production\"", "operator |", "command tee", "comment # note",
      ])
    #expect(
      kinds("echo ${A:-$(pwd)} $1 2>&1 && ls \\\n  -la") == [
        "command echo", "variable ${A:-$(pwd)}", "variable $1", "operator 2>&", "number 1", "operator &&",
        "command ls", "option -la",
      ])
  }

  /// The tokens together are always the same text.
  @Test(arguments: [
    "", "'open", "\"a\\", "$", "${", "$(a (b) ", "a\\", "\\\n", "a\r\nb", "\u{1F1E9}\u{1F1EA} x;;&", "(((",
  ])
  func bashKeepsTheText(_ source: String) {
    #expect(cfTokenizeBash(source).map(\.value).joined() == source)
  }

  private func parts(_ source: String) -> [CfTerminalOutput.Part] { CfTerminalOutput(source).parts }

  @Test func terminalStyles() {
    let parts = parts(
      "a\u{1B}[1;31mb\u{1B}[0mc\u{1B}[38;5;208md\u{1B}[48;2;1;2;3me\u{1B}[mf\u{1B}[4:3mg\u{1B}[4:0mh")
    #expect(parts.map(\.value) == ["a", "b", "c", "d", "e", "f", "g", "h"])
    #expect(parts[1].style == CfTerminalStyle(foreground: .palette(1), isBold: true))
    #expect(parts[2].style == CfTerminalStyle())
    #expect(parts[3].style.foreground == .rgb(255, 135, 0))
    #expect(parts[4].style.background == .rgb(1, 2, 3))
    #expect(parts[6].style.isUnderlined && !parts[7].style.isUnderlined)
  }

  @Test func terminalLinks() {
    let parts = parts(
      "\u{1B}]8;;https://example.com\u{07}ok\u{1B}]8;;\u{1B}\\ \u{1B}]8;;javascript:1\u{07}no\u{1B}]8;;\u{07}"
    )
    #expect(parts.map(\.value) == ["ok", " no"])
    #expect(parts.map(\.link) == [URL(string: "https://example.com"), nil])
  }

  /// Sequences that move the cursor or have no end leave no characters.
  @Test func terminalControls() {
    #expect(
      parts("\u{1B}[2J\u{1B}[1;1Ha\u{1B}]0;title\u{07}b\u{1B}Pq\u{1B}\\c\u{08}d\u{1B}(Be").map(\.value) == [
        "abcde"
      ])
    #expect(parts("\u{1B}[>4;2ma").map(\.style) == [CfTerminalStyle()])
    #expect(parts("a\u{1B}[").map(\.value) == ["a"])
    #expect(parts(String(repeating: "\u{1B}]", count: 50_000) + "x").map(\.value).joined().hasSuffix("x"))
  }

  @Test func tableColumns() {
    let widths = { CfProseTableLayout.widths($0, smallest: 100, available: $1) }
    #expect(widths([50, 80], 300) == [50, 80])
    #expect(widths([50, 500], 250) == [50, 200])
    #expect(widths([200, 500], 150) == [100, 100])
  }
}

struct MarkdownTests {
  private func blocks(_ source: String, _ features: CfMarkdownFeatures = .init()) -> [MarkdownNode] {
    MarkdownDocument(source, features: features).blocks
  }

  @Test func headings() {
    let headings = cfMarkdownHeadings("# A `b` c!\n\n> ## A b c\n\n- ### Über uns\n\n# !", idPrefix: "p-")
    #expect(headings.map(\.id) == ["p-a-b-c", "p-a-b-c-1", "p-über-uns", "p-section"])
    #expect(headings.map(\.level) == [1, 2, 3, 1])
    #expect(headings.first?.text == "A b c!")
  }

  @Test func tablesAndTasks() {
    let table = blocks("| a | b |\n| :-: | --: |\n| 1 |")
    #expect(table.first?.kind == .table([.center, .trailing]))
    #expect(table.first?.children.map(\.plainText) == ["ab", "1"])
    #expect(
      blocks("- [x] a\n- [ ] b").first?.children.map(\.kind) == [.task(isDone: true), .task(isDone: false)])
    #expect(blocks("3. a").first?.kind == .list(start: 3))
  }

  @Test func footnotes() {
    let document = MarkdownDocument("a[^x] b[^y] c[^none]\n\n[^y]: Y\n[^x]: X\n[^z]: Z", features: .init())
    #expect(document.footnotes.map(\.plainText) == ["X", "Y"])
    #expect(document.blocks.map(\.plainText) == ["a b c[^none]"])
  }

  @Test func featuresCanBeOff() {
    let off = CfMarkdownFeatures(
      tables: false, taskLists: false, strikethrough: false, autolinks: false, footnotes: false, images: false
    )
    let text = "| a |\n| - |\n\n~~b~~ www.example.com\n\n- [x] c[^1]\n\n[^1]: d"
    #expect(blocks(text, off).map(\.kind) == [.paragraph, .paragraph, .list(start: nil)])
    #expect(blocks(text, off)[1].plainText == "~~b~~ www.example.com")
    #expect(blocks("www.example.com").first?.children.first?.kind == .link("http://www.example.com"))
  }

  /// A deep text must not overflow the stack.
  @Test func deepText() {
    #expect(blocks(String(repeating: "> ", count: 20_000) + "a").map(\.plainText).joined().contains("a"))
    let nested = String(repeating: "*a **b ", count: 5000) + String(repeating: "** *", count: 5000)
    #expect(!blocks(nested).isEmpty)
    #expect(!blocks(String(repeating: "[", count: 50_000)).isEmpty)
  }

  @Test(arguments: [
    ("https://example.com", true), ("/status", true), ("#a", true), ("//example.com", true),
    ("mailto:a@b.c", false),
    ("javascript:alert(1)", false), ("java\nscript:alert(1)", false), (" JAVASCRIPT:1", false),
    ("\u{200B}data:text/html,a", false), ("HTTPS://example.com", true), ("a?b=c:d", true),
  ]) func addresses(_ url: String, _ isAllowed: Bool) {
    #expect(MarkdownAddress.isAllowed(url, protocols: ["http", "https"]) == isAllowed)
  }

  @Test func codeMeta() {
    let meta = MarkdownCodeMeta("title=\"app one.swift\" {1,4-6}")
    #expect(meta.title == "app one.swift")
    #expect(meta.highlightLines == [1, 4, 5, 6])
    #expect(MarkdownCodeMeta("{1-99999999999}").highlightLines.count <= 10_001)
    #expect(MarkdownCodeMeta("{6-4}").highlightLines == [])
  }

  @Test func targets() {
    #expect(MarkdownTarget.id(of: URL(string: "#%C3%BCber")!, idPrefix: "p-") == "p-über")
    #expect(MarkdownTarget.id(of: MarkdownTarget.url(MarkdownTarget.note(2)), idPrefix: "p-") == "cf-note-2")
    #expect(MarkdownTarget.id(of: URL(string: "https://example.com#a")!, idPrefix: "") == nil)
  }
}
