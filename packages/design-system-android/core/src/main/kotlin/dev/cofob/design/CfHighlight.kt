package dev.cofob.design

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString

/** Text with a mark on each place where [query] occurs. */
@Composable
public fun CfHighlight(text: String, query: String, modifier: Modifier = Modifier, caseSensitive: Boolean = false) {
    val mark = SpanStyle(CofobTheme.colors.markerContrast, background = CofobTheme.colors.marker)
    Text(highlight(text, query, caseSensitive, mark), modifier)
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
