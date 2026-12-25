package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAlert
import dev.cofob.design.CfButton
import dev.cofob.design.CfCopyLabels
import dev.cofob.design.CfLinkUnderline
import dev.cofob.design.CfProseSize
import dev.cofob.design.CfResponsiveImage
import dev.cofob.design.CfSize
import dev.cofob.design.CfTableOfContents
import dev.cofob.design.CfTableOfContentsItem
import dev.cofob.design.CfTone
import dev.cofob.design.cfLinkStyles
import dev.cofob.design.cfSections
import dev.cofob.design.cfTokenizeBash
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.hills
import dev.cofob.design.markdown.CfMarkdown
import dev.cofob.design.markdown.CfMarkdownComponents
import dev.cofob.design.markdown.CfMarkdownFeatures
import dev.cofob.design.markdown.CfMarkdownHtml
import dev.cofob.design.markdown.cfMarkdownHeadings
import dev.cofob.design.rememberCfSectionState
import kotlinx.coroutines.delay

@Composable
fun MarkdownExample() {
    CfMarkdown(
        """
        Install the package, then import the **styles** once.

        Read the [setup guide](https://design.cofob.dev) for `npm` and _pnpm_.
        """.trimIndent(),
    )
}

@Composable
fun MarkdownSyntaxExample() {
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
        """.trimIndent(),
        size = CfProseSize.Default,
        headingOffset = 1,
    )
}

@Composable
fun MarkdownTableExample() {
    CfMarkdown(
        """
        | Service | Status     | Latency |
        | :------ | :--------- | ------: |
        | API     | Healthy    |   42 ms |
        | Search  | `degraded` |  310 ms |
        """.trimIndent(),
    )
}

@Composable
fun MarkdownTasksExample() {
    CfMarkdown(
        """
        - [x] Write the tests
        - [x] Update the changelog
        - [ ] Publish the packages
          - [ ] npm
          - [ ] GitHub Packages
        """.trimIndent(),
    )
}

@Composable
fun MarkdownCodeExample() {
    CfMarkdown(
        """
        ~~~js
        const theme = "dark";
        applyTheme(theme);
        ~~~
        """.trimIndent(),
    )
}

@Composable
fun MarkdownCodeTitleExample() {
    CfMarkdown(
        """
        ~~~js title="theme.js" {2}
        const theme = "dark";
        applyTheme(theme);
        ~~~
        """.trimIndent(),
    )
}

@Composable
fun MarkdownPlainCodeExample() {
    CfMarkdown(
        """
        ~~~js
        applyTheme("system");
        ~~~
        """.trimIndent(),
        copyable = false,
        showLanguage = false,
    )
}

@Composable
fun MarkdownHighlightExample() {
    CfMarkdown(
        """
        ~~~bash
        npm install @cofob/design-system-markdown --save
        ~~~
        """.trimIndent(),
        highlight = { code, language -> if (language == "bash") cfTokenizeBash(code) else null },
    )
}

@Composable
fun MarkdownComponentsExample() {
    CfMarkdown(
        """
        Restart the server after the update.

        > The restart takes about one minute.

        See the [status page](/status).
        """.trimIndent(),
        components = CfMarkdownComponents(
            quote = { content -> CfAlert(tone = CfTone.Warning) { content() } },
            linkStyles = cfLinkStyles(CfLinkUnderline.Always, quiet = true),
        ),
        onLinkClick = {},
    )
}

@Composable
fun MarkdownFeaturesExample() {
    CfMarkdown(
        """
        # Not a table

        | a | b |
        | - | - |

        ~~Not removed~~ and www.example.com is not a link.

        - [x] Not a task[^1]

        ![Smiling fox](https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp)
        """.trimIndent(),
        headingOffset = 2,
        features = CfMarkdownFeatures(
            tables = false,
            taskLists = false,
            strikethrough = false,
            autolinks = false,
            footnotes = false,
            images = false,
        ),
    )
}

@Composable
fun MarkdownContentsExample() {
    val source = """
        ## Install

        Add the package.

        ### Requirements

        Node.js 24 or later.

        ## Configure

        Set the theme. See [Install](#install).
    """.trimIndent()
    val scroll = rememberScrollState()
    val sections = rememberCfSectionState(scroll)
    val items = remember { cfMarkdownHeadings(source).map { CfTableOfContentsItem(it.id, it.text) } }
    Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        CfTableOfContents(items, sections, Modifier.weight(1f))
        Column(Modifier.weight(1f).height(240.dp).verticalScroll(scroll).cfSections(sections)) {
            CfMarkdown(source, sections = sections)
        }
    }
}

@Composable
fun MarkdownUntrustedExample() {
    CfMarkdown(
        """
        <img src=x onerror=alert(1)> **Hello!**

        [This](javascript:alert(1)) is not a link, but [this](https://example.com) is.
        """.trimIndent(),
        html = CfMarkdownHtml.Omit,
        linkProtocols = listOf("https"),
        features = CfMarkdownFeatures(images = false),
    )
}

@Composable
fun MarkdownInlineExample() {
    CfMarkdown("Fix the **crash** in `parse()` with empty lists", inline = true)
}

@Composable
fun MarkdownLineBreaksExample() {
    CfMarkdown("Kind regards,\nAlex", breaks = true)
}

@Composable
fun MarkdownLinksExample() {
    var opened by remember { mutableStateOf("none") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfMarkdown(
            "See [Theming](wiki:Theming), the [source](https://github.com/cofob/design-system), " +
                "or the [channel](irc://irc.example/design).",
            transformLinkUrl = { it.replace(Regex("^wiki:"), "/wiki/") },
            linkProtocols = listOf("https", "irc"),
            onLinkClick = { opened = it },
        )
        Text("Opened: $opened")
    }
}

@Composable
fun MarkdownImagesExample() {
    CfMarkdown(
        "![A lake between two hills](lake \"Lake\")",
        transformImageUrl = { "https://images.example/$it" },
        components = CfMarkdownComponents(
            // An app loads the file with this URL.
            image = { CfResponsiveImage(hills(Color(0xFF7DD3FC), Color(0xFF166534)), it.alt, caption = it.title) },
        ),
    )
}

@Composable
fun MarkdownStreamingExample() {
    var length by remember { mutableIntStateOf(answer.length) }
    LaunchedEffect(length) {
        if (length < answer.length) {
            delay(30)
            length = minOf(length + 3, answer.length)
        }
    }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfButton({ length = 0 }, size = CfSize.Sm) { Text("Stream") }
        CfMarkdown(answer.take(length))
    }
}

@Composable
fun MarkdownLabelsExample() {
    CfMarkdown(
        """
        - [x] Fertig

        ~~~js
        start();
        ~~~
        """.trimIndent(),
        copyLabels = CfCopyLabels("Kopieren", "Kopiert", "Noch einmal"),
    )
}

private val answer = """
    ### Answer

    The build has **two** steps:

    1. Compile the packages.
    2. Build the site.

    ~~~bash
    npm run build
    npm run build:site
    ~~~
""".trimIndent()

val MarkdownPage = Page(
    "Markdown",
    listOf(
        Example("Basic") { MarkdownExample() },
        Example("Syntax") { MarkdownSyntaxExample() },
        Example("Table") { MarkdownTableExample() },
        Example("Task list") { MarkdownTasksExample() },
        Example("Code") { MarkdownCodeExample() },
        Example("Code title and marked lines") { MarkdownCodeTitleExample() },
        Example("Code without a toolbar") { MarkdownPlainCodeExample() },
        Example("Highlighting") { MarkdownHighlightExample() },
        Example("Custom components") { MarkdownComponentsExample() },
        Example("Without some syntax") { MarkdownFeaturesExample() },
        Example("Table of contents") { MarkdownContentsExample() },
        Example("Untrusted text") { MarkdownUntrustedExample() },
        Example("Inline") { MarkdownInlineExample() },
        Example("Line breaks") { MarkdownLineBreaksExample() },
        Example("Links") { MarkdownLinksExample() },
        Example("Images") { MarkdownImagesExample() },
        Example("Streaming") { MarkdownStreamingExample() },
        Example("Translated labels") { MarkdownLabelsExample() },
    ),
)
