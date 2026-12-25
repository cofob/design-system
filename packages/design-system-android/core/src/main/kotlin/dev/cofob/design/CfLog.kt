package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextIndent
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.DecimalStyle
import java.util.Locale

public enum class CfLogTone { Neutral, Muted, Warning, Danger }

/**
 * A line of [CfLog]. The text can have several lines.
 *
 * @param id identity of the line. It must fit into a `Bundle`.
 * @param level a short name, for example `info`.
 * @param tone the default follows the common names of the level: debug, warn, error.
 */
@Immutable
public class CfLogLine(
    public val id: Any,
    public val text: String,
    public val time: Instant? = null,
    public val level: String? = null,
    public val tone: CfLogTone = levelTone(level),
)

private fun levelTone(level: String?): CfLogTone = when (level?.lowercase(Locale.ROOT)) {
    "trace", "debug" -> CfLogTone.Muted
    "warn", "warning" -> CfLogTone.Warning
    "error", "fatal", "critical" -> CfLogTone.Danger
    else -> CfLogTone.Neutral
}

/**
 * The output of a service or a build that still runs. It draws only the visible lines. It follows new lines while the
 * reader is at the end.
 *
 * @param label name of the log for screen readers.
 * @param query marks each place with this text.
 * @param announce screen readers say new lines.
 * @param bordered turn it off in a [CfPanel].
 */
@Composable
public fun CfLog(
    lines: List<CfLogLine>,
    label: String,
    modifier: Modifier = Modifier,
    query: String = "",
    timeZone: ZoneId = ZoneId.systemDefault(),
    locale: Locale = currentLocale(),
    announce: Boolean = false,
    bordered: Boolean = true,
    state: LazyListState = rememberLazyListState(lines.lastIndex.coerceAtLeast(0)),
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusLg)
    val frame = if (bordered) Modifier.clip(shape).border(1.dp, colors.border, shape) else Modifier
    val format = remember(timeZone, locale) {
        DateTimeFormatter.ofPattern("HH:mm:ss", locale).withDecimalStyle(DecimalStyle.of(locale)).withZone(timeZone)
    }
    FollowEnd(state, lines)
    BarLayout(modifier.then(frame).background(colors.surface), fill = false) {
        SelectionContainer {
            LazyColumn(
                Modifier.fillMaxWidth().semantics { contentDescription = label },
                state,
                PaddingValues(metrics.space3, metrics.space2),
            ) {
                itemsIndexed(lines, { _, line -> line.id }) { index, line ->
                    val live = announce && index == lines.lastIndex
                    LogText(line, query, format, Modifier.semantics { if (live) liveRegion = LiveRegionMode.Polite })
                }
            }
        }
    }
}

@Composable
private fun FollowEnd(state: LazyListState, lines: List<CfLogLine>) {
    var following by remember(state) { mutableStateOf(true) }
    LaunchedEffect(state) {
        snapshotFlow { if (state.isScrollInProgress) !state.canScrollForward else null }
            .collect { atEnd -> if (atEnd != null) following = atEnd }
    }
    LaunchedEffect(state, lines.lastOrNull()?.id) {
        if (following && lines.isNotEmpty()) state.scrollToItem(lines.lastIndex)
    }
}

@Composable
private fun LogText(line: CfLogLine, query: String, format: DateTimeFormatter, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val tone = when (line.tone) {
        CfLogTone.Neutral -> colors.text
        CfLogTone.Muted -> colors.textMuted
        CfLogTone.Warning -> colors.warning
        CfLogTone.Danger -> colors.danger
    }
    val mark = SpanStyle(colors.markerContrast, background = colors.marker)
    val style = cfTextStyle(metrics.fontSm.small).copy(
        fontFamily = FontFamily.Monospace,
        // The lines after the first one start two characters later.
        textIndent = TextIndent(restLine = metrics.fontSm.small * 1.2f),
    )
    val text = remember(line, query, format, tone, mark) {
        buildAnnotatedString {
            line.time?.let { withStyle(SpanStyle(colors.textMuted)) { append(format.format(it) + " ") } }
            line.level?.let { withStyle(SpanStyle(tone)) { append(it.padEnd(5) + " ") } }
            // With a level, only the level has the color of a problem.
            val problem = line.tone == CfLogTone.Warning || line.tone == CfLogTone.Danger
            withStyle(SpanStyle(if (line.level != null && problem) colors.text else tone)) {
                append(highlight(line.text, query, caseSensitive = false, mark))
            }
        }
    }
    Text(text, modifier.fillMaxWidth(), style = style)
}
