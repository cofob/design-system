package dev.cofob.design

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withLink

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
    val link = SpanStyle(CofobTheme.colors.danger, textDecoration = TextDecoration.Underline)
    CfAlert(title = title, tone = CfTone.Danger) {
        errors.forEach { error ->
            val focusRequester = error.focusRequester
            if (focusRequester == null) {
                Text(error.message)
            } else {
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
