package dev.cofob.design.markdown

import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.relocation.bringIntoView
import androidx.compose.ui.res.stringResource
import dev.cofob.design.CfCodeHighlighter
import dev.cofob.design.CfCopyLabels
import dev.cofob.design.CfLinkUnderline
import dev.cofob.design.CfProse
import dev.cofob.design.CfProseSize
import dev.cofob.design.CfSectionState
import dev.cofob.design.CfTypography
import dev.cofob.design.cfCopyLabels
import dev.cofob.design.cfLinkStyles
import kotlinx.coroutines.launch

/**
 * Markdown text with the components of the design system.
 *
 * @param inline shows only the text in one paragraph, for a title or a short message.
 * @param headingOffset adds to the level of each heading.
 * @param breaks a new line in the source is a new line in the text.
 * @param highlight splits code into tokens with colors. The package has no highlighter.
 * @param linkProtocols a link with another protocol becomes text.
 * @param transformLinkUrl changes a URL before the check. Null removes the link.
 * @param onLinkClick opens a link. By default, the browser opens it, and a relative link becomes text.
 * @param mentions makes links from parts of the text. Keep the same object while its answers do not change.
 * @param sections positions of the headings, for a [dev.cofob.design.CfTableOfContents] and for links in the text.
 */
@Composable
public fun CfMarkdown(
    source: String,
    modifier: Modifier = Modifier,
    size: CfProseSize = CfProseSize.Narrow,
    inline: Boolean = false,
    headingOffset: Int = 0,
    breaks: Boolean = false,
    features: CfMarkdownFeatures = CfMarkdownFeatures(),
    html: CfMarkdownHtml = CfMarkdownHtml.Escape,
    highlight: CfCodeHighlighter? = null,
    copyable: Boolean = true,
    showLanguage: Boolean = true,
    copyLabels: CfCopyLabels = cfCopyLabels(),
    components: CfMarkdownComponents = CfMarkdownComponents(),
    linkProtocols: List<String> = DefaultLinkProtocols,
    imageProtocols: List<String> = DefaultImageProtocols,
    transformLinkUrl: (String) -> String? = { it },
    transformImageUrl: (String) -> String? = { it },
    onLinkClick: ((String) -> Unit)? = null,
    mentions: CfMarkdownMentions? = null,
    sections: CfSectionState? = null,
) {
    val text = remember(source, features, mentions) { MarkdownText(source, features, mentions) }
    val scope = rememberCoroutineScope()
    val targets = remember { mutableMapOf<String, BringIntoViewRequester>() }
    val clickLink by rememberUpdatedState(onLinkClick)
    val renderer = MarkdownRenderer(
        text = text,
        headingOffset = headingOffset,
        breaks = breaks,
        images = features.images,
        html = html,
        highlight = highlight,
        copyable = copyable,
        showLanguage = showLanguage,
        copyLabels = copyLabels,
        components = components,
        linkProtocols = linkProtocols,
        imageProtocols = imageProtocols,
        transformLinkUrl = transformLinkUrl,
        transformImageUrl = transformImageUrl,
        sections = sections,
        styles = InlineStyles(
            components.linkStyles ?: cfLinkStyles(CfLinkUnderline.Always),
            CfTypography.code,
            stringResource(R.string.cf_markdown_footnote_back),
        ),
        onLink = if (onLinkClick == null) null else { { clickLink?.invoke(it) } },
        onSection = { id -> scope.launch { sections?.scrollTo(id) } },
        onTarget = { id -> scope.launch { targets[id]?.bringIntoView() } },
        target = { targets.getOrPut(it, ::BringIntoViewRequester) },
    )
    if (inline) {
        Text(renderer.inlineText(), modifier)
    } else {
        // Two sections with a part of the source can have the same content, so the selection is for all of it.
        CfProse(modifier, size) {
            with(renderer) {
                Blocks(text.root)
                Footnotes()
            }
        }
    }
}
