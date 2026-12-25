package dev.cofob.design

import android.icu.text.ListFormatter
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.contextmenu.builder.item
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PointMode
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale
import kotlin.math.abs
import kotlinx.coroutines.launch

public enum class CfChatMessageStatus { Sending, Sent, Read, Failed }

/** Plain has no bubble, for a sticker or a photo. Event is a centered text, such as "Ada joined". */
public enum class CfChatMessageVariant { Bubble, Plain, Event }

/** Messages that show the name and the avatar. Screen readers always get the name. */
public enum class CfChatAuthors { All, Others, None }

/**
 * Message of a [CfChatThread].
 *
 * @param id identity of the message. A thread cannot have it twice.
 * @param text can have links, see [cfLinkStyles].
 * @param time shows the time and the date separators.
 * @param timestamp replaces the text of [time].
 * @param own the user wrote it.
 * @param edited the text was changed after it was sent.
 * @param summary what screen readers say when the message arrives. Set it for a [content] without [text].
 * @param content parts below the text, such as a [CfLinkPreview] or a [CfPoll].
 */
@Immutable
public class CfChatMessage(
    public val id: String,
    public val author: String,
    public val text: AnnotatedString = AnnotatedString(""),
    public val time: Instant? = null,
    public val timestamp: String? = null,
    public val own: Boolean = false,
    public val status: CfChatMessageStatus? = null,
    public val variant: CfChatMessageVariant = CfChatMessageVariant.Bubble,
    public val edited: Boolean = false,
    public val avatar: Painter? = null,
    public val summary: String = text.text,
    public val content: (@Composable ColumnScope.() -> Unit)? = null,
) {
    public constructor(
        id: String,
        author: String,
        text: String,
        time: Instant? = null,
        timestamp: String? = null,
        own: Boolean = false,
        status: CfChatMessageStatus? = null,
        variant: CfChatMessageVariant = CfChatMessageVariant.Bubble,
        edited: Boolean = false,
        avatar: Painter? = null,
        summary: String = text,
        content: (@Composable ColumnScope.() -> Unit)? = null,
    ) : this(id, author, AnnotatedString(text), time, timestamp, own, status, variant, edited, avatar, summary, content)

    /** The same message with another status. */
    public fun withStatus(status: CfChatMessageStatus?): CfChatMessage =
        CfChatMessage(id, author, text, time, timestamp, own, status, variant, edited, avatar, summary, content)
}

/** Texts of a [CfChatThread]. */
@Immutable
public class CfChatThreadLabels(
    public val sending: String,
    public val sent: String,
    public val read: String,
    public val failed: String,
    public val retry: String,
    public val newMessages: String,
    public val latest: String,
    public val edited: String,
    public val select: String,
    public val typing: (List<String>) -> String,
)

@Composable
public fun cfChatThreadLabels(
    sending: String = stringResource(R.string.cf_message_sending),
    sent: String = stringResource(R.string.cf_message_sent),
    read: String = stringResource(R.string.cf_message_read),
    failed: String = stringResource(R.string.cf_message_failed),
    retry: String = stringResource(R.string.cf_message_retry),
    newMessages: String = stringResource(R.string.cf_new_messages),
    latest: String = stringResource(R.string.cf_latest_messages),
    edited: String = stringResource(R.string.cf_message_edited),
    select: String = stringResource(R.string.cf_message_select),
    typing: ((List<String>) -> String)? = null,
): CfChatThreadLabels {
    val resources = LocalResources.current
    return CfChatThreadLabels(sending, sent, read, failed, retry, newMessages, latest, edited, select, typing ?: { names ->
        when {
            names.size > 3 -> resources.getString(R.string.cf_typing_many)
            names.size == 1 -> resources.getString(R.string.cf_typing_one, names[0])
            else -> resources.getString(R.string.cf_typing_some, ListFormatter.getInstance().format(names))
        }
    })
}

/**
 * Messages of a conversation. It draws only the visible ones, so it can have thousands. It stays at the end while the
 * reader is there. Otherwise a button shows the number of new messages. Older messages at the start do not move the view.
 *
 * @param state shows a message or the end, see [CfChatThreadState].
 * @param unreadFrom ID of the first new message. A line is above it, and the thread opens there.
 * @param selected IDs of the selected messages. Each message then has a checkbox. Null for no checkboxes.
 * @param focusableMessages arrow keys move the focus from message to message.
 * @param onLoadOlder runs near the first message. Set it while there are older messages, and add them at the start.
 * @param onLoadNewer runs near the last message. Set it while there are later messages, and add them at the end.
 * @param onJumpToEnd shows a button that goes to the end, and runs before that. Show the last messages here if they are
 * not in the list.
 * @param dateLabels replaces the text of a date separator, for example with "Today".
 * @param typing names of the people who write now.
 * @param onRetry adds a button to messages with the status Failed.
 * @param fullHeight fills a container with a height, such as a [CfPanel].
 * @param actions content next to each message, such as a button that opens a menu.
 * @param menu actions of a message. The menu opens as a [CfContextMenu].
 */
@Composable
public fun CfChatThread(
    messages: List<CfChatMessage>,
    modifier: Modifier = Modifier,
    state: CfChatThreadState = rememberCfChatThreadState(),
    label: String = stringResource(R.string.cf_conversation),
    authors: CfChatAuthors = CfChatAuthors.All,
    unreadFrom: String? = null,
    selected: Set<String>? = null,
    onSelectedChange: (Set<String>) -> Unit = {},
    focusableMessages: Boolean = false,
    onLoadOlder: (() -> Unit)? = null,
    onLoadNewer: (() -> Unit)? = null,
    onJumpToEnd: (() -> Unit)? = null,
    timeZone: ZoneId = ZoneId.systemDefault(),
    locale: Locale = currentLocale(),
    dateLabels: Map<LocalDate, String> = emptyMap(),
    typing: List<String> = emptyList(),
    onRetry: ((CfChatMessage) -> Unit)? = null,
    fullHeight: Boolean = false,
    labels: CfChatThreadLabels = cfChatThreadLabels(),
    actions: (@Composable (CfChatMessage) -> Unit)? = null,
    menu: ((CfChatMessage) -> List<CfMenuEntry>)? = null,
    onMenuSelect: (CfChatMessage, CfMenuItem) -> Unit = { _, _ -> },
) {
    val metrics = CofobTheme.metrics
    val scope = rememberCoroutineScope()
    val size = if (fullHeight) Modifier.fillMaxSize() else Modifier.widthIn(max = 704.dp).fillMaxWidth().heightIn(max = 512.dp)
    val shape = if (fullHeight) RectangleShape else RoundedCornerShape(metrics.radius2xl)
    state.Update(messages, unreadFrom, paging = onLoadNewer != null)
    state.Load(messages, onLoadOlder, onLoadNewer)
    Box(modifier.then(size).clip(shape).chatCanvas()) {
        val rows = remember(messages, timeZone, locale, dateLabels) { ChatRows(messages, timeZone, locale, dateLabels) }
        // The last message is the first item. So the end stays in view when the keyboard opens and when a row grows.
        LazyColumn(
            Modifier
                .then(if (fullHeight) Modifier.fillMaxSize() else Modifier.fillMaxWidth())
                .drawWithContent { if (state.opened || unreadFrom == null) drawContent() }
                .semantics {
                    contentDescription = label
                    collectionInfo = CollectionInfo(messages.size, 1)
                },
            state.list,
            PaddingValues(metrics.space4),
            reverseLayout = true,
            verticalArrangement = Arrangement.Top,
        ) {
            item(CfChatThreadState.END) { Typing(typing, labels) }
            items(messages.size, { messages[messages.lastIndex - it].id }, { messages[messages.lastIndex - it].variant }) {
                val index = messages.lastIndex - it
                val message = messages[index]
                Column(Modifier.fillMaxWidth().padding(top = rows.space(index, message.id == unreadFrom)), Arrangement.spacedBy(metrics.space3)) {
                    rows.date(index)?.let { date -> Line(date, Modifier.align(Alignment.CenterHorizontally).semantics { heading() }) }
                    if (message.id == unreadFrom) UnreadLine(labels.newMessages)
                    if (message.variant == CfChatMessageVariant.Event) {
                        Event(message.text, Modifier.align(Alignment.CenterHorizontally).padding(bottom = metrics.space2))
                    } else {
                        val row = ChatRow(
                            message,
                            time = message.timestamp ?: message.time?.let(rows::time),
                            groupStart = rows.startsGroup(index),
                            groupEnd = rows.startsGroup(index + 1),
                            showsAuthor = authors == CfChatAuthors.All || authors == CfChatAuthors.Others && !message.own,
                            marked = state.shown == message.id || selected != null && message.id in selected,
                        )
                        val select = selected?.let {
                            { onSelectedChange(if (message.id in selected) selected - message.id else selected + message.id) }
                        }
                        RowMenu(menu?.let { { it(message) } }, { onMenuSelect(message, it) }, message.author) { menuModifier ->
                            MessageRow(row, labels, focusableMessages, select, onRetry, actions, menuModifier)
                        }
                    }
                }
            }
        }
        EndButtons(state, labels, onJumpToEnd, Modifier.matchParentSize()) { action -> scope.launch { action() } }
        if (state.announcement.isNotEmpty()) {
            Box(
                Modifier.size(1.dp).semantics {
                    liveRegion = LiveRegionMode.Polite
                    contentDescription = state.announcement
                },
            )
        }
    }
}

/** Two grids of dots on the color of the canvas. */
@Composable
private fun Modifier.chatCanvas(): Modifier {
    val colors = CofobTheme.colors
    return background(colors.chatCanvas).drawWithCache {
        val area = size
        fun dots(step: Float, x: Float, y: Float) = buildList {
            for (row in 0..(area.height / step).toInt()) {
                for (column in 0..(area.width / step).toInt()) add(Offset((column + x) * step, (row + y) * step))
            }
        }
        val dots = dots(28.dp.toPx(), 0.2f, 0.3f)
        val soft = dots(36.dp.toPx(), 0.8f, 0.7f)
        val width = 2.5.dp.toPx()
        onDrawBehind {
            drawPoints(dots, PointMode.Points, colors.chatDot, width, StrokeCap.Round)
            drawPoints(soft, PointMode.Points, colors.chatDotSoft, width, StrokeCap.Round)
        }
    }
}

/** What the rows need from the messages around them. It reads only the messages that are visible. */
internal class ChatRows(
    private val messages: List<CfChatMessage>,
    private val timeZone: ZoneId,
    locale: Locale,
    private val dateLabels: Map<LocalDate, String>,
) {
    private val dateFormat = DateTimeFormatter.ofLocalizedDate(FormatStyle.LONG).withLocale(locale)
    private val timeFormat = DateTimeFormatter.ofLocalizedTime(FormatStyle.SHORT).withLocale(locale).withZone(timeZone)

    private fun day(index: Int): LocalDate? = messages[index].time?.atZone(timeZone)?.toLocalDate()

    private fun startsDay(index: Int): Boolean {
        val day = day(index) ?: return false
        var previous = index - 1
        while (previous >= 0 && messages[previous].time == null) previous--
        return previous < 0 || day(previous) != day
    }

    fun time(time: Instant): String = timeFormat.format(time)

    /** Date separator before this message. */
    fun date(index: Int): String? =
        if (startsDay(index)) day(index)?.let { dateLabels[it] ?: dateFormat.format(it) } else null

    fun startsGroup(index: Int): Boolean {
        val message = messages.getOrNull(index) ?: return true
        val previous = messages.getOrNull(index - 1) ?: return true
        return previous.variant == CfChatMessageVariant.Event ||
            message.variant == CfChatMessageVariant.Event ||
            previous.author != message.author ||
            previous.own != message.own ||
            startsDay(index)
    }

    @Composable
    @ReadOnlyComposable
    fun space(index: Int, unread: Boolean): Dp {
        val metrics = CofobTheme.metrics
        val previous = messages.getOrNull(index - 1) ?: return 0.dp
        val afterLine = previous.variant == CfChatMessageVariant.Event
        return if (!afterLine && (unread || startsGroup(index))) metrics.space3 else metrics.space1
    }
}

private class ChatRow(
    val message: CfChatMessage,
    val time: String?,
    val groupStart: Boolean,
    val groupEnd: Boolean,
    val showsAuthor: Boolean,
    val marked: Boolean,
)

@Composable
private fun lineStyle(): TextStyle =
    cfTextStyle(CofobTheme.metrics.fontXs.small, lineHeight = CofobTheme.metrics.lineHeightSnug)

/** A date between the messages. */
@Composable
private fun Line(text: String, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Text(
        text,
        modifier.background(colors.surfaceRaised, CircleShape).padding(metrics.space3, metrics.space1),
        colors.textMuted,
        style = lineStyle(),
    )
}

@Composable
private fun Event(text: AnnotatedString, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Text(
        text,
        modifier.background(colors.surfaceRaised, RoundedCornerShape(metrics.radiusLg)).padding(metrics.space3, metrics.space1),
        colors.textMuted,
        textAlign = TextAlign.Center,
        style = lineStyle(),
    )
}

@Composable
private fun UnreadLine(text: String) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Text(
        text,
        Modifier
            .fillMaxWidth()
            .semantics { heading() }
            .background(colors.accentSoft, CircleShape)
            .padding(metrics.space3, metrics.space1),
        colors.accent,
        textAlign = TextAlign.Center,
        style = lineStyle().copy(fontWeight = CfConstants.fontWeightSemibold),
    )
}

/** @param modifier for the bubble, which opens the menu. */
@Composable
private fun MessageRow(
    row: ChatRow,
    labels: CfChatThreadLabels,
    focusable: Boolean,
    onSelect: (() -> Unit)?,
    onRetry: ((CfChatMessage) -> Unit)?,
    actions: (@Composable (CfChatMessage) -> Unit)?,
    modifier: Modifier,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val message = row.message
    val interactionSource = remember { MutableInteractionSource() }
    val mark = if (row.marked) {
        Modifier.drawBehind {
            val space = metrics.space1.toPx()
            drawRoundRect(
                colors.accentSoft,
                Offset(-space, -space),
                Size(size.width + 2 * space, size.height + 2 * space),
                CornerRadius(metrics.radiusLg.toPx()),
            )
        }
    } else {
        Modifier
    }
    val focus = if (focusable) Modifier.focusRing(interactionSource, metrics.radiusLg).focusable(interactionSource = interactionSource) else Modifier
    Box(Modifier.fillMaxWidth().then(focus).then(mark)) {
        val parts = buildList<@Composable RowScope.() -> Unit> {
            if (row.showsAuthor) add { MessageAvatar(row) }
            add {
                Bubble(row, labels, onRetry, modifier.weight(1f, fill = false))
            }
            if (actions != null) add { Box(Modifier.align(Alignment.Top)) { actions(message) } }
        }
        Row(
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (onSelect != null) SelectMark(row.marked)
            Row(
                Modifier.weight(1f),
                Arrangement.spacedBy(metrics.space2, if (message.own) Alignment.End else Alignment.Start),
                Alignment.Bottom,
            ) { (if (message.own) parts.reversed() else parts).forEach { it() } }
        }
        if (onSelect != null) {
            val name = listOfNotNull("${labels.select}: ${message.author}", row.time).joinToString()
            Box(
                Modifier
                    .matchParentSize()
                    .focusRing(interactionSource, metrics.radiusLg)
                    .toggleable(row.marked, interactionSource, null, role = Role.Checkbox) { onSelect() }
                    .semantics { contentDescription = name },
            )
        }
    }
}

/** The whole row changes the selection, so the mark itself is only a picture. */
@Composable
private fun SelectMark(checked: Boolean) {
    Box(Modifier.clearAndSetSemantics {}) {
        val props = ChoiceProps(
            role = Role.Checkbox,
            state = ToggleableState(checked),
            onClick = {},
            size = CfSize.Md,
            enabled = false,
            description = null,
            error = null,
            dimmed = false,
            label = {},
        )
        CofobTheme.style.renderers.Choice(props, Modifier)
    }
}

/** The avatar is at the last message of a group. The other messages have an empty place. */
@Composable
private fun MessageAvatar(row: ChatRow) {
    val narrow = LocalWindowInfo.current.containerDpSize.width <= 420.dp
    val size = if (narrow) CfSize.Sm else CfSize.Md
    if (row.groupEnd) {
        CfAvatar(row.message.author, image = row.message.avatar, contentDescription = null, size = size)
    } else {
        Spacer(Modifier.size(if (narrow) CofobTheme.metrics.space8 else CofobTheme.metrics.space10))
    }
}

@Composable
private fun Bubble(
    row: ChatRow,
    labels: CfChatThreadLabels,
    onRetry: ((CfChatMessage) -> Unit)?,
    modifier: Modifier,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val message = row.message
    val frame = if (message.variant == CfChatMessageVariant.Plain) {
        Modifier
    } else {
        val large = metrics.radiusXl
        val small = metrics.radiusSm
        val shape = RoundedCornerShape(
            topStart = if (row.groupStart) large else small,
            topEnd = if (row.groupStart) large else small,
            bottomStart = if (row.groupEnd && message.own) large else small,
            bottomEnd = if (row.groupEnd && !message.own) large else small,
        )
        Modifier
            .shadows(shadowSm(), shape)
            .background(if (message.own) colors.accentSoft else colors.surfaceRaised, shape)
            .padding(metrics.space4, metrics.space2)
    }
    val showsName = row.groupStart && row.showsAuthor
    Column(modifier.widthIn(max = 608.dp).semantics(mergeDescendants = true) {}.then(frame)) {
        if (showsName) {
            Text(
                message.author,
                Modifier.align(if (message.own) Alignment.End else Alignment.Start).padding(bottom = metrics.space1),
                colors.accent,
                style = cfTextStyle(metrics.fontSm.small, CfConstants.fontWeightBold),
            )
        } else {
            Box(Modifier.semantics { contentDescription = message.author })
        }
        CompositionLocalProvider(LocalContentColor provides colors.text) {
            if (message.text.isNotEmpty()) Text(message.text)
            message.content?.let {
                Column(
                    if (message.text.isNotEmpty()) Modifier.padding(top = metrics.space2) else Modifier,
                    Arrangement.spacedBy(metrics.space2),
                    content = it,
                )
            }
        }
        MessageMeta(row, labels, onRetry, Modifier.align(Alignment.End))
    }
}

/** The time and the status in the end corner of a message. */
@Composable
private fun MessageMeta(row: ChatRow, labels: CfChatThreadLabels, onRetry: ((CfChatMessage) -> Unit)?, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val message = row.message
    if (row.time == null && message.status == null && !message.edited) return
    FlowRow(
        modifier.padding(top = metrics.space1),
        Arrangement.spacedBy(metrics.space2, Alignment.End),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        val style = lineStyle()
        if (message.edited) Text(labels.edited, color = colors.textMuted, style = style)
        row.time?.let { Text(it, color = colors.textMuted, style = style) }
        message.status?.let { status ->
            val text = when (status) {
                CfChatMessageStatus.Sending -> labels.sending
                CfChatMessageStatus.Sent -> labels.sent
                CfChatMessageStatus.Read -> labels.read
                CfChatMessageStatus.Failed -> labels.failed
            }
            val failed = status == CfChatMessageStatus.Failed
            // Only a problem and the start of a new try are worth an announcement.
            val live = failed || status == CfChatMessageStatus.Sending
            Text(
                text,
                Modifier.semantics { if (live) liveRegion = LiveRegionMode.Polite },
                if (failed) colors.danger else colors.textMuted,
                style = style,
            )
            if (failed && onRetry != null) {
                val interactionSource = remember { MutableInteractionSource() }
                Text(
                    labels.retry,
                    Modifier
                        .outsideTarget(24.dp, square = false)
                        .clickable(interactionSource, clickIndication(), role = Role.Button) { onRetry(message) }
                        .minimumInteractiveComponentSize()
                        .focusRing(interactionSource, metrics.radiusSm),
                    colors.accent,
                    fontWeight = CfConstants.fontWeightSemibold,
                    textDecoration = TextDecoration.Underline,
                    style = style,
                )
            }
        }
    }
}

@Composable
private fun Typing(names: List<String>, labels: CfChatThreadLabels) {
    if (names.isEmpty()) return
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Row(
        Modifier
            .padding(top = metrics.space3)
            .background(colors.surfaceRaised, CircleShape)
            .padding(metrics.space3, metrics.space1)
            .semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite },
        Arrangement.spacedBy(metrics.space2),
        Alignment.CenterVertically,
    ) {
        TypingDots(colors.textMuted)
        Text(labels.typing(names), color = colors.textMuted, style = lineStyle())
    }
}

@Composable
private fun TypingDots(color: Color) {
    val scale = CofobTheme.metrics.densityScale
    // Without animations in the settings, the value does not change.
    val time = rememberInfiniteTransition(label = "typing").animateFloat(
        0f,
        1f,
        infiniteRepeatable(tween(1200, easing = LinearEasing)),
        label = "typing",
    )
    Canvas(Modifier.size(20.8.dp * scale, 4.8.dp * scale)) {
        val radius = size.height / 2
        repeat(3) { index ->
            val phase = (time.value - index * 0.15f + 1f) % 1f
            val alpha = 0.3f + 0.7f * (1f - abs(phase * 2 - 1f))
            val x = radius + index * (size.width - 2 * radius) / 2
            drawCircle(color.copy(alpha = color.alpha * alpha), radius, Offset(x, radius))
        }
    }
}

@Composable
private fun EndButtons(
    state: CfChatThreadState,
    labels: CfChatThreadLabels,
    onJumpToEnd: (() -> Unit)?,
    modifier: Modifier,
    launch: (suspend () -> Unit) -> Unit,
) {
    val metrics = CofobTheme.metrics
    Box(modifier.padding(metrics.space3)) {
        if (state.unseen.isNotEmpty()) {
            CfButton(
                { launch { state.showFirstUnseen() } },
                Modifier.align(Alignment.BottomCenter).shadows(shadowMd(), RoundedCornerShape(metrics.radiusMd)),
                variant = CfButtonVariant.Secondary,
                size = CfSize.Sm,
            ) {
                Text(labels.newMessages)
                CfBadge(cfFormatNumber(state.unseen.size.toLong()), tone = CfTone.Accent)
            }
        } else if (onJumpToEnd != null && state.farFromEnd) {
            val colors = CofobTheme.colors
            val interactionSource = remember { MutableInteractionSource() }
            val go = {
                onJumpToEnd()
                launch { state.jumpToEnd() }
            }
            Box(
                Modifier
                    .align(Alignment.BottomEnd)
                    .clickable(interactionSource, clickIndication(), onClickLabel = null, role = Role.Button, onClick = go)
                    .semantics { contentDescription = labels.latest }
                    .minimumInteractiveComponentSize()
                    .focusRing(interactionSource, metrics.radiusFull)
                    .shadows(shadowMd(), CircleShape)
                    .background(if (interactionSource.isHighlighted()) colors.surfaceMuted else colors.surfaceRaised, CircleShape)
                    .border(1.dp, colors.border, CircleShape)
                    .size(metrics.controlHeightMd),
                Alignment.Center,
            ) { Icon(CfIcons.ArrowDown, contentDescription = null, Modifier.size(metrics.icon4_5), colors.text) }
        }
    }
}
