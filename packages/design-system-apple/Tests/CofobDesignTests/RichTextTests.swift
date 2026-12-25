import CofobMarkdown
import Foundation
import Testing

@testable import CofobDesign

struct RichTextTests {
  private let plan = """
    ## Release plan

    - Write the **notes**
    - Publish the *package*

    1. One
    2. Two

    See the [guide](https://example.com/guide) and `code`.
    """

  @Test func readsAndWritesMarkdown() {
    let text = CfRichText(markdown: plan)
    #expect(
      text.blocks.map(\.kind) == [
        .heading(2), .bulletItem, .bulletItem, .orderedItem, .orderedItem, .paragraph,
      ])
    #expect(
      text.blocks[1].spans == [CfRichTextSpan("Write the "), CfRichTextSpan("notes", formats: [.bold])])
    #expect(text.markdown == plan)
  }

  @Test func escapesMarkdown() {
    for text in ["# no heading", "- no item", "1. no item", "*a* _b_ `c` [d](e)", "a < b & c"] {
      let markdown = CfRichText(text).markdown
      #expect(CfRichText(markdown: markdown) == CfRichText(text), "\(markdown)")
    }
  }

  @Test func putsSpacesOutsideOfFormats() {
    let spans = [
      CfRichTextSpan("a "), CfRichTextSpan(" b ", formats: [.bold]),
      CfRichTextSpan("c", formats: [.bold, .italic]),
      CfRichTextSpan(" d", formats: [.italic]),
    ]
    #expect(CfRichText(blocks: [CfRichTextBlock(spans)]).markdown == "a  **b *c*** *d*")
  }

  @Test func writesHTML() {
    #expect(
      CfRichText(markdown: "Use <b> & **bold**\n\n- [a](https://a.dev/?b=\"c\")\n- `x`").html
        == "<p>Use &lt;b&gt; &amp; <strong>bold</strong></p><ul><li><a href=\"https://a.dev/?b=%22c%22\">a</a></li>"
        + "<li><code>x</code></li></ul>")
  }

  @MainActor @Test func keepsTheValue() {
    let value = CfRichText(markdown: plan)
    let state = CfRichTextState(value)
    #expect(state.value == value)
    #expect(state.text == value.text)
    #expect(String(state.attributed.characters).contains("\u{2022}\tWrite the notes\n"))
    #expect(String(state.attributed.characters).contains("2.\tTwo\n"))
  }

  @MainActor @Test func removesLinksWithOtherProtocols() {
    let state = CfRichTextState(CfRichText(markdown: "[a](irc://a.example) [b](https://b.example)"))
    #expect(state.value.markdown == "a [b](https://b.example)")
    #expect(!state.setLink(URL(string: "javascript:alert(1)")))
  }

  @MainActor @Test func insertsBlocks() {
    let state = CfRichTextState()
    state.insert(CfRichText(markdown: "## Steps\n\nOpen it.\n\n- a"))
    #expect(state.value.markdown == "## Steps\n\nOpen it.\n\n- a")
    state.kind = .orderedItem
    #expect(state.value.markdown == "## Steps\n\nOpen it.\n\n1. a")
    state.kind = .paragraph
    #expect(state.value.markdown == "## Steps\n\nOpen it.\n\na")
    state.insert(CfRichText(markdown: "b\n\n# c"))
    #expect(state.value.markdown == "## Steps\n\nOpen it.\n\nab\n\n# c")
  }
}
