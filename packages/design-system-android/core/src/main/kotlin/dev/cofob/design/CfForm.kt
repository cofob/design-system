package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withLink
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/** An error in the summary of a [CfForm]. A click on it moves the focus to the field with [focusRequester]. */
public class CfFormError(public val message: String, public val focusRequester: FocusRequester? = null)

/**
 * Fields and buttons in a column, with a list of the errors above them.
 *
 * Show each error at its field too.
 *
 * @param summary title of the list. The list shows only if [errors] is not empty.
 */
@Composable
public fun CfForm(
    modifier: Modifier = Modifier,
    summary: String? = null,
    errors: List<CfFormError> = emptyList(),
    content: @Composable ColumnScope.() -> Unit,
) {
    Column(modifier, Arrangement.spacedBy(CofobTheme.metrics.space4)) {
        if (summary != null && errors.isNotEmpty()) ErrorSummary(summary, errors)
        content()
    }
}

@Composable
private fun ErrorSummary(title: String, errors: List<CfFormError>) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusLg)
    Column(
        Modifier
            .fillMaxWidth()
            .semantics { liveRegion = LiveRegionMode.Assertive }
            .background(colors.dangerSurface, shape)
            .border(1.dp, colors.dangerBorder, shape)
            .padding(horizontal = metrics.space4, vertical = metrics.space3),
        Arrangement.spacedBy(metrics.space1),
    ) {
        CompositionLocalProvider(LocalContentColor provides colors.danger) {
            Text(title, fontWeight = CfConstants.fontWeightSemibold)
            errors.forEach { error ->
                val focusRequester = error.focusRequester
                if (focusRequester == null) {
                    Text(error.message)
                } else {
                    val link = SpanStyle(colors.danger, textDecoration = TextDecoration.Underline)
                    Text(
                        buildAnnotatedString {
                            withLink(
                                LinkAnnotation.Clickable("error", TextLinkStyles(link)) { focusRequester.requestFocus() },
                            ) { append(error.message) }
                        },
                    )
                }
            }
        }
    }
}
