package dev.cofob.design

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withLink

/** When a link has an underline. [Hover] is also for the keyboard focus. */
public enum class CfLinkUnderline { Always, Hover, None }

/**
 * Styles for a link in a sentence, for `LinkAnnotation`.
 *
 * @param quiet the link has the color of the text and an underline.
 */
@Composable
@ReadOnlyComposable
public fun cfLinkStyles(
    underline: CfLinkUnderline = CfLinkUnderline.Hover,
    quiet: Boolean = false,
): TextLinkStyles {
    val colors = CofobTheme.colors
    val line = if (underline == CfLinkUnderline.None) TextDecoration.None else TextDecoration.Underline
    val active = SpanStyle(if (quiet) Color.Unspecified else colors.accentHover, textDecoration = line)
    return TextLinkStyles(
        style = SpanStyle(
            color = if (quiet) Color.Unspecified else colors.accent,
            textDecoration = if (quiet || underline == CfLinkUnderline.Always) line else TextDecoration.None,
        ),
        focusedStyle = active.copy(background = colors.accentSoftHover),
        hoveredStyle = active,
        pressedStyle = active.copy(background = colors.accentSoft),
    )
}

/** Link that opens [url] in the browser or in the app for it. */
@Composable
public fun CfLink(
    text: String,
    url: String,
    modifier: Modifier = Modifier,
    underline: CfLinkUnderline = CfLinkUnderline.Hover,
    quiet: Boolean = false,
) {
    CfLink(text, LinkAnnotation.Url(url, cfLinkStyles(underline, quiet)), modifier)
}

/** Link to a place in the app. */
@Composable
public fun CfLink(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    underline: CfLinkUnderline = CfLinkUnderline.Hover,
    quiet: Boolean = false,
) {
    CfLink(text, LinkAnnotation.Clickable(text, cfLinkStyles(underline, quiet)) { onClick() }, modifier)
}

@Composable
private fun CfLink(text: String, link: LinkAnnotation, modifier: Modifier) {
    Text(buildAnnotatedString { withLink(link) { append(text) } }, modifier)
}
