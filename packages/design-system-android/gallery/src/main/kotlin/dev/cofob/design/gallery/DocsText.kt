package dev.cofob.design.gallery

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withLink
import androidx.compose.ui.text.withStyle
import dev.cofob.design.CfCodeBlock
import dev.cofob.design.CfCodeHighlighter
import dev.cofob.design.CfCodeToken
import dev.cofob.design.CfCodeTokenKind
import dev.cofob.design.CfLinkUnderline
import dev.cofob.design.CfProse
import dev.cofob.design.CfProseListScope
import dev.cofob.design.CfProseSize
import dev.cofob.design.CfTypography
import dev.cofob.design.cfLinkStyles
import dev.cofob.design.tokens.CfConstants

/**
 * A text of the documentation.
 *
 * @param open opens the page of a component.
 * @param start text before the [spans].
 */
@Composable
fun docsText(spans: List<Docs.Span>, open: (String) -> Unit, start: AnnotatedString = AnnotatedString("")): AnnotatedString {
    val links = cfLinkStyles(CfLinkUnderline.Always)
    val code = CfTypography.code
    return buildAnnotatedString {
        append(start)
        spans.forEach { span ->
            val content = { if (span.code) withStyle(code) { append(span.text) } else append(span.text) }
            when {
                span.component != null -> withLink(LinkAnnotation.Clickable(span.component, links) { open(span.component) }) { content() }
                span.url != null -> withLink(LinkAnnotation.Url(span.url, links)) { content() }
                else -> content()
            }
        }
    }
}

fun strong(text: String): AnnotatedString = AnnotatedString(text, SpanStyle(fontWeight = CfConstants.fontWeightSemibold))

@Composable
fun DocsBlocks(blocks: List<Docs.Block>, open: (String) -> Unit) {
    CfProse(size = CfProseSize.Full) {
        blocks.forEach { block ->
            when (block.kind) {
                Docs.Kind.Heading -> Heading(docsText(block.content, open))
                Docs.Kind.Paragraph -> Paragraph(docsText(block.content, open))
                Docs.Kind.List -> BulletList { DocsItems(block.items, open) }
                Docs.Kind.Code -> block.code?.let { DocsCode(it) }
            }
        }
    }
}

@Composable
private fun CfProseListScope.DocsItems(items: List<Docs.Item>, open: (String) -> Unit) {
    items.forEach { item ->
        if (item.items.isEmpty()) {
            Item(docsText(item.content, open))
        } else {
            Item {
                Paragraph(docsText(item.content, open))
                BulletList { DocsItems(item.items, open) }
            }
        }
    }
}

private val kinds = listOf(
    CfCodeTokenKind.Comment, CfCodeTokenKind.Constant, CfCodeTokenKind.Function, CfCodeTokenKind.Keyword, CfCodeTokenKind.String,
)

/** The file has the positions of the colors, so the app needs no highlighter. */
@Composable
fun DocsCode(code: Docs.Code, modifier: Modifier = Modifier) {
    val highlighter = remember(code) {
        CfCodeHighlighter { text, _ ->
            buildList {
                var end = 0
                code.colors.chunked(3).forEach { (from, to, kind) ->
                    if (from > end) add(CfCodeToken(text.substring(end, from)))
                    add(CfCodeToken(text.substring(from, to), kinds[kind]))
                    end = to
                }
                add(CfCodeToken(text.substring(end)))
            }
        }
    }
    CfCodeBlock(code.text, modifier, code.language, highlight = highlighter)
}
