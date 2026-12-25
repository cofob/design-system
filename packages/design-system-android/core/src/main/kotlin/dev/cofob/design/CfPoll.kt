package dev.cofob.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import kotlin.math.roundToInt

/** Answer of a [CfPoll]. [votes] does not include the vote of the user. */
@Immutable
public class CfPollOption(public val id: String, public val label: String, public val votes: Int = 0)

/** Texts of a [CfPoll]. */
@Immutable
public class CfPollLabels(
    public val vote: String,
    public val change: String,
    public val closed: String,
    public val votes: (Int) -> String,
)

@Composable
public fun cfPollLabels(
    vote: String = stringResource(R.string.cf_poll_vote),
    change: String = stringResource(R.string.cf_poll_change),
    closed: String = stringResource(R.string.cf_poll_closed),
): CfPollLabels {
    val resources = LocalResources.current
    return CfPollLabels(vote, change, closed) { resources.getQuantityString(R.plurals.cf_poll_votes, it, it) }
}

/**
 * Question with answers and votes. The results are visible after the vote.
 *
 * @param selected the answers of the user. Empty before the vote.
 * @param multiple more than one answer is possible.
 * @param closed shows the results, and nobody can vote.
 */
@Composable
public fun CfPoll(
    question: String,
    options: List<CfPollOption>,
    selected: Set<String>,
    onSelectedChange: (Set<String>) -> Unit,
    modifier: Modifier = Modifier,
    multiple: Boolean = false,
    closed: Boolean = false,
    labels: CfPollLabels = cfPollLabels(),
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    var draft by rememberSaveable(stateSaver = IdsSaver) { mutableStateOf(selected) }
    val voted = selected.isNotEmpty()
    val shown = voted || closed
    val results = pollResults(options, selected)
    Column(modifier, Arrangement.spacedBy(metrics.space2)) {
        Text(
            question,
            Modifier.semantics { heading() },
            colors.textStrong,
            fontWeight = CfConstants.fontWeightSemibold,
        )
        Column(if (multiple) Modifier else Modifier.selectableGroup()) {
            options.forEachIndexed { index, option ->
                val checked = option.id in (if (shown) selected else draft)
                val props = ChoiceProps(
                    role = if (multiple) Role.Checkbox else Role.RadioButton,
                    state = ToggleableState(checked),
                    onClick = {
                        draft = if (!multiple) setOf(option.id) else if (checked) draft - option.id else draft + option.id
                    },
                    size = CfSize.Md,
                    enabled = !shown,
                    description = null,
                    error = null,
                    dimmed = false,
                    label = { PollAnswer(option.label, if (shown) results.shares[index] else null) },
                )
                CofobTheme.style.renderers.Choice(props, Modifier)
            }
        }
        FlowRow(
            Modifier.fillMaxWidth(),
            Arrangement.SpaceBetween,
            itemVerticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                listOfNotNull(labels.votes(results.total), labels.closed.takeIf { closed }).joinToString(" · "),
                Modifier.semantics { liveRegion = LiveRegionMode.Polite },
                colors.textMuted,
                style = cfTextStyle(metrics.fontSm.small),
            )
            if (!closed) {
                CfButton(
                    onClick = {
                        if (voted) draft = selected
                        onSelectedChange(if (voted) emptySet() else draft)
                    },
                    variant = if (voted) CfButtonVariant.Ghost else CfButtonVariant.Secondary,
                    size = CfSize.Sm,
                    enabled = voted || draft.isNotEmpty(),
                ) { Text(if (voted) labels.change else labels.vote) }
            }
        }
    }
}

/** Poll that remembers the vote. */
@Composable
public fun CfPoll(
    question: String,
    options: List<CfPollOption>,
    modifier: Modifier = Modifier,
    initiallySelected: Set<String> = emptySet(),
    multiple: Boolean = false,
    closed: Boolean = false,
    labels: CfPollLabels = cfPollLabels(),
) {
    var selected by rememberSaveable(stateSaver = IdsSaver) { mutableStateOf(initiallySelected) }
    CfPoll(question, options, selected, { selected = it }, modifier, multiple, closed, labels)
}

private val IdsSaver = listSaver<Set<String>, String>({ it.toList() }, { it.toSet() })

@Composable
private fun PollAnswer(label: String, share: Int?) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(metrics.space1)) {
        Row(horizontalArrangement = Arrangement.spacedBy(metrics.space2)) {
            Text(label, Modifier.weight(1f))
            share?.let {
                val style = cfTextStyle(metrics.fontSm.small).copy(fontFeatureSettings = "tnum")
                Text(formatPercent(it / 100f), color = colors.textMuted, style = style)
            }
        }
        share?.let {
            Canvas(Modifier.fillMaxWidth().height(4.dp * metrics.densityScale)) {
                val corner = CornerRadius(size.height / 2)
                drawRoundRect(colors.border, cornerRadius = corner)
                val width = size.width * it / 100
                val start = if (layoutDirection == LayoutDirection.Ltr) 0f else size.width - width
                if (it > 0) drawRoundRect(colors.accent, Offset(start, 0f), Size(width, size.height), corner)
            }
        }
    }
}

internal class PollResults(val total: Int, val shares: List<Int>)

/** The votes with the vote of the user, and the part of each answer in percent. */
internal fun pollResults(options: List<CfPollOption>, value: Set<String>): PollResults {
    val votes = options.map { it.votes + if (it.id in value) 1 else 0 }
    val total = votes.sum()
    return PollResults(total, votes.map { if (total == 0) 0 else (it * 100f / total).roundToInt() })
}
