package dev.cofob.design.markdown

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.text.TextLinkStyles

/** Parts of the syntax that an application can turn off. Without [images], the alternative text replaces the image. */
public data class CfMarkdownFeatures(
    val tables: Boolean = true,
    val taskLists: Boolean = true,
    val strikethrough: Boolean = true,
    val autolinks: Boolean = true,
    val footnotes: Boolean = true,
    val images: Boolean = true,
)

/** What happens with HTML in the text. It is never rendered. */
public enum class CfMarkdownHtml { Escape, Omit }

/** Image in Markdown. The [url] has an allowed protocol. */
@Immutable
public class CfMarkdownImage(public val url: String, public val alt: String, public val title: String?)

/** Code block in Markdown. [meta] is the text after the language. */
@Immutable
public class CfMarkdownCode(public val code: String, public val language: String?, public val meta: String?)

/**
 * Own content for some elements.
 *
 * @param image shows an image. The package loads no files, so without it the alternative text is shown.
 * @param linkStyles look of the links, for example [dev.cofob.design.cfLinkStyles].
 */
@Immutable
public class CfMarkdownComponents(
    public val image: (@Composable (CfMarkdownImage) -> Unit)? = null,
    public val quote: (@Composable (content: @Composable () -> Unit) -> Unit)? = null,
    public val code: (@Composable (CfMarkdownCode) -> Unit)? = null,
    public val linkStyles: TextLinkStyles? = null,
)

/**
 * Makes links from parts of the text, for example from `#12` or `@mira`. Code and the text of other links stay as they are.
 *
 * @param find gets each match of the [pattern] and returns its link, or null to keep the text.
 */
@Immutable
public class CfMarkdownMentions(public val pattern: Regex, public val find: (MatchResult) -> CfMarkdownMention?)

/**
 * A link in place of a match of [CfMarkdownMentions].
 *
 * @param detail text after the [label], for example a title.
 * @param isDone draws a line through the [detail].
 */
@Immutable
public class CfMarkdownMention(
    public val url: String,
    public val label: String,
    public val detail: String? = null,
    public val isDone: Boolean = false,
)

/** Heading of a Markdown text, for a table of contents. */
public data class CfMarkdownHeading(val id: String, val level: Int, val text: String)

/** The headings with the IDs that [CfMarkdown] gives them. */
public fun cfMarkdownHeadings(source: String, features: CfMarkdownFeatures = CfMarkdownFeatures()): List<CfMarkdownHeading> =
    MarkdownText(source, features).headings.values.toList()

internal val DefaultLinkProtocols = listOf("http", "https", "mailto", "tel")
internal val DefaultImageProtocols = listOf("http", "https")

/** Characters that a browser ignores in a URL. With them, `java\nscript:` is a protocol. */
private val Ignored =
    Regex("[\\u0000-\\u0020\\u007f-\\u00a0\\u00ad\\u200b-\\u200f\\u2028-\\u202f\\u2060-\\u206f\\ufeff]")
private val Host = Regex("^[\\\\/]{2}")
private val Protocol = Regex("^([^:/?#\\\\]*):")

internal fun isAllowedUrl(url: String, protocols: List<String>): Boolean {
    val compact = url.replace(Ignored, "")
    if (Host.containsMatchIn(compact)) return "https" in protocols || "http" in protocols
    val protocol = urlProtocol(url) ?: return true
    return protocols.any { it.removeSuffix(":").equals(protocol, ignoreCase = true) }
}

/** The text before a colon, or null for a relative URL. */
internal fun urlProtocol(url: String): String? =
    Protocol.find(url.replace(Ignored, ""))?.groupValues?.get(1)

internal class CodeMeta(val title: String?, val highlightLines: Set<Int>)

/** Reads the text after the language, such as `title="app.kt" {1,4-6}`. */
internal fun parseCodeMeta(meta: String?): CodeMeta {
    val title = Regex("(?:^|\\s)title=(?:\"([^\"]*)\"|'([^']*)')").find(meta.orEmpty())
    val ranges = Regex("(?:^|\\s)\\{([\\d,\\s-]+)\\}").find(meta.orEmpty())?.groupValues?.get(1).orEmpty().split(",")
    val lines = ranges.flatMapTo(mutableSetOf()) { range ->
        val numbers = range.split("-").map { it.trim().toIntOrNull() }
        val first = numbers.first() ?: return@flatMapTo emptyList()
        // A wrong range must not fill the memory.
        first..minOf(numbers.last() ?: first, MAX_LINE)
    }
    return CodeMeta(title?.groupValues?.drop(1)?.firstOrNull { it.isNotEmpty() }, lines)
}

private const val MAX_LINE = 10_000
