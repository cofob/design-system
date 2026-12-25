package dev.cofob.design

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString

/** Text with a mark on each place where [query] occurs. */
@Composable
public fun CfHighlight(text: String, query: String, modifier: Modifier = Modifier, caseSensitive: Boolean = false) {
    Text(cfHighlight(text, query, caseSensitive), modifier)
}

/** The text of a [CfHighlight], for a component that takes a text with styles. */
@Composable
@ReadOnlyComposable
public fun cfHighlight(text: String, query: String, caseSensitive: Boolean = false): AnnotatedString {
    val mark = SpanStyle(CofobTheme.colors.markerContrast, background = CofobTheme.colors.marker)
    return highlight(text, query, caseSensitive, mark)
}

internal fun highlight(text: String, query: String, caseSensitive: Boolean, mark: SpanStyle): AnnotatedString =
    buildAnnotatedString {
        append(text)
        val word = query.trim()
        if (word.isEmpty()) return@buildAnnotatedString
        var start = text.indexOf(word, ignoreCase = !caseSensitive)
        while (start >= 0) {
            addStyle(mark, start, start + word.length)
            start = text.indexOf(word, start + word.length, ignoreCase = !caseSensitive)
        }
    }
