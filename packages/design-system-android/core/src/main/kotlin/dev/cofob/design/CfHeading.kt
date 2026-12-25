package dev.cofob.design

import androidx.compose.foundation.layout.FlowRow
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow

public enum class CfHeadingSize { Sm, Md, Lg, Xl, Xxl }

/**
 * Heading. Screen readers move between headings.
 *
 * @param level 1 to 6. It sets the size if there is no [size].
 */
@Composable
public fun CfHeading(
    text: String,
    modifier: Modifier = Modifier,
    level: Int = 2,
    size: CfHeadingSize? = null,
    maxLines: Int = Int.MAX_VALUE,
) {
    Text(
        text,
        modifier.semantics { heading() },
        overflow = TextOverflow.Ellipsis,
        maxLines = maxLines,
        style = headingStyle(level, size),
    )
}

/** Heading with other content in the text, for example a [CfBlueLine]. */
@Composable
public fun CfHeading(
    modifier: Modifier = Modifier,
    level: Int = 2,
    size: CfHeadingSize? = null,
    content: @Composable () -> Unit,
) {
    ProvideTextStyle(headingStyle(level, size)) {
        FlowRow(modifier.semantics(mergeDescendants = true) { heading() }) { content() }
    }
}
