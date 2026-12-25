import CofobDesign
import CofobMarkdown
import SwiftUI

struct MarkdownPage: View {
  @State private var opened = "none"
  @State private var section: String?
  @State private var length = answer.count
  @State private var isStreaming = false

  var body: some View {
    Examples {
      Example("Basic") {
        CfMarkdown(
          """
          Install the package, then import the **styles** once.

          Read the [setup guide](https://design.cofob.dev) for `npm` and _pnpm_.
          """)
      }
      Example("Syntax") {
        CfMarkdown(
          """
          ## Release notes

          Text can be **strong**, _emphasized_, ~~removed~~, or `code`.
          A bare address becomes a link: https://design.cofob.dev

          1. Build the site.
          2. Publish it:
             - to staging
             - to production

          ---

          The cache lives for one day.[^cache]

          > Check the preview before you publish.

          [^cache]: Files with a hash in the name live for a year.
          """, size: .default, headingOffset: 1)
      }
      Example("Table") {
        CfMarkdown(
          """
          | Service | Status     | Latency |
          | :------ | :--------- | ------: |
          | API     | Healthy    |   42 ms |
          | Search  | `degraded` |  310 ms |
          """)
      }
      Example("Task list") {
        CfMarkdown(
          """
          - [x] Write the tests
          - [x] Update the changelog
          - [ ] Publish the packages
            - [ ] npm
            - [ ] GitHub Packages
          """)
      }
      Example("Code") {
        CfMarkdown(
          """
          ~~~js
          const theme = "dark";
          applyTheme(theme);
          ~~~
          """)
      }
      Example("Code title and marked lines") {
        CfMarkdown(
          """
          ~~~js title="theme.js" {2}
          const theme = "dark";
          applyTheme(theme);
          ~~~
          """)
      }
      Example("Code without a toolbar") {
        CfMarkdown(
          """
          ~~~js
          applyTheme("system");
          ~~~
          """, copyable: false, showLanguage: false)
      }
      Example("Highlighting") {
        CfMarkdown(
          """
          ~~~bash
          npm install @cofob/design-system-markdown --save
          ~~~
          """, highlight: { code, language in language == "bash" ? cfTokenizeBash(code) : nil })
      }
      Example("Custom components") {
        CfMarkdown(
          """
          Restart the server after the update.

          > The restart takes about one minute.

          See the [status page](/status).
          """, components: CfMarkdownComponents().quote { content in CfAlert(tone: .warning) { content } },
          onLinkClick: { _ in })
      }
      Example("Without some syntax") {
        CfMarkdown(
          """
          # Not a table

          | a | b |
          | - | - |

          ~~Not removed~~ and www.example.com is not a link.

          - [x] Not a task[^1]

          ![Smiling fox](https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp)
          """, headingOffset: 2,
          features: CfMarkdownFeatures(
            tables: false, taskLists: false, strikethrough: false, autolinks: false, footnotes: false,
            images: false))
      }
      Example("Table of contents") { MarkdownContents(section: $section) }
      Example("Heading IDs") {
        CfMarkdown(
          """
          ### Backups

          Link to this section with [#policy-backups](#backups).
          """, idPrefix: "policy-")
      }
      Example("Untrusted text") {
        CfMarkdown(
          """
          <img src=x onerror=alert(1)> **Hello!**

          [This](javascript:alert(1)) is not a link, but [this](https://example.com) is.
          """, features: CfMarkdownFeatures(images: false), html: .omit, linkProtocols: ["https"])
      }
      Example("Inline") { CfMarkdown("Fix the **crash** in `parse()` with empty lists", inline: true) }
      Example("Line breaks") { CfMarkdown("Kind regards,\nAlex", breaks: true) }
      Example("Links") {
        CfMarkdown(
          "See [Theming](wiki:Theming), the [source](https://github.com/cofob/design-system), or the [channel](irc://irc.example/design).",
          linkProtocols: ["https", "irc"],
          transformLinkUrl: { $0.replacing(/^wiki:/, with: "/wiki/") }, onLinkClick: { opened = $0 })
        Text("Opened: \(opened)")
      }
      Example("Images") {
        CfMarkdown(
          """
          ![Smiling fox](ph-silver/084.647a049ccbc2.webp "Fox")

          ![Blue rectangle](\(Self.rectangle))
          """, imageProtocols: ["https", "data"],
          transformImageUrl: {
            if $0.hasPrefix("data:") { return $0 }
            return SampleImage.usesNetwork ? "https://sticks.cfb.wtf/\($0)" : nil
          })
      }
      Example("Streaming") {
        VStack(alignment: .leading, spacing: 16) {
          Button("Stream") {
            length = 0
            isStreaming = true
          }
          .buttonStyle(.cf(size: .sm))
          CfMarkdown(String(Self.answer.prefix(length)))
        }
        .task(id: isStreaming) {
          guard isStreaming else { return }
          while length < Self.answer.count, (try? await Task.sleep(for: .milliseconds(30))) != nil {
            length += 3
          }
          isStreaming = false
        }
      }
      Example("Translated labels") {
        CfMarkdown(
          """
          ~~~js
          start();
          ~~~
          """, copyLabels: CfCopyLabels(copy: "Kopieren", copied: "Kopiert", error: "Noch einmal"))
      }
    }
  }

  private static let answer = """
    ### Answer

    The build has **two** steps:

    1. Compile the packages.
    2. Build the site.

    ~~~bash
    npm run build
    npm run build:site
    ~~~
    """

  /// A PNG image with 160 × 80 pixels.
  private static let rectangle =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAABQAQMAAACkk+x3AAAAA1BMVEUOpemnQgKgAAAAFklEQVR42mNgGAWjYBSMglEwCgYeAAAGkAAB8Q2GVgAAAABJRU5ErkJggg=="
}

private struct MarkdownContents: View {
  @Binding var section: String?

  private let source = """
    ## Install

    Add the package.

    ### Requirements

    Node.js 24 or later.

    ## Configure

    Set the theme. See [Install](#install).
    """

  var body: some View {
    CfGrid(columns: 2) {
      CfTableOfContents(
        items: cfMarkdownHeadings(source, idPrefix: "guide-").map {
          CfTableOfContentsItem($0.text, id: $0.id)
        },
        activeId: $section)
      ScrollView { CfMarkdown(source, idPrefix: "guide-") }
        .cfSections(activeId: $section)
        .frame(height: 240)
        .accessibilityLabel("Guide")
    }
  }
}
