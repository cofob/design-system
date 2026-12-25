package dev.cofob.design

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import dev.cofob.design.tokens.CfConstants

public enum class CfFigureCaptionPosition { Top, Bottom }

/**
 * Picture, code, or table with a caption.
 *
 * @param number number of the figure. It is shown after [label].
 * @param credit author of the picture.
 */
@Composable
public fun CfFigure(
    modifier: Modifier = Modifier,
    caption: String? = null,
    label: String = stringResource(R.string.cf_figure),
    number: String? = null,
    credit: String? = null,
    captionPosition: CfFigureCaptionPosition = CfFigureCaptionPosition.Bottom,
    content: @Composable () -> Unit,
) {
    val text: @Composable () -> Unit = {
        if (caption != null || number != null || credit != null) FigureCaption(caption, label, number, credit)
    }
    Column(modifier, Arrangement.spacedBy(CofobTheme.metrics.space2)) {
        if (captionPosition == CfFigureCaptionPosition.Top) text()
        content()
        if (captionPosition == CfFigureCaptionPosition.Bottom) text()
    }
}

@Composable
private fun FigureCaption(caption: String?, label: String, number: String?, credit: String?) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Column(Modifier.semantics(mergeDescendants = true) {}) {
        if (caption != null || number != null) {
            Text(
                buildAnnotatedString {
                    if (number != null) {
                        withStyle(SpanStyle(colors.textStrong, fontWeight = CfConstants.fontWeightSemibold)) {
                            append("$label $number.")
                        }
                        if (caption != null) append(" ")
                    }
                    caption?.let(::append)
                },
                color = colors.textMuted,
                style = cfTextStyle(metrics.fontSm.small),
            )
        }
        credit?.let { Text(it, color = colors.textMuted, style = cfTextStyle(metrics.fontXs.small)) }
    }
}
