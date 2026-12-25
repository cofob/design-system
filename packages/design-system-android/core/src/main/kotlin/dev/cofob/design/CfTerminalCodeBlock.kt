package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import dev.cofob.design.tokens.CfConstants
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds

/** Command and its [output]. The output can have ANSI colors and links. */
@Immutable
public class CfTerminalEntry(public val command: String, public val output: String? = null)

/**
 * Commands of a terminal and their output. Each command has a copy button.
 *
 * @param label name of the terminal, or what the commands do.
 * @param prompt text before each command. The copied text does not have it.
 * @param outputLabel name of an output for screen readers. Its number follows it.
 */
@Composable
public fun CfTerminalCodeBlock(
    entries: List<CfTerminalEntry>,
    modifier: Modifier = Modifier,
    label: String = stringResource(R.string.cf_terminal),
    prompt: String = "$",
    outputLabel: String = stringResource(R.string.cf_command_output),
    copyable: Boolean = true,
    copyLabels: CfCopyLabels = cfCopyLabels(copy = stringResource(R.string.cf_copy_command)),
    copyResetAfter: Duration = 1800.milliseconds,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    CodeFrame(
        modifier,
        header = {
            Text(
                label,
                Modifier.padding(vertical = metrics.space1_5),
                colors.textMuted,
                style = codeStyle(metrics.fontXs.small, CfConstants.fontWeightSemibold).copy(letterSpacing = 0.035.em),
            )
        },
        copy = null,
    ) {
        entries.forEachIndexed { index, entry ->
            if (index > 0) HorizontalDivider(thickness = 1.dp, color = colors.border)
            Command(entry.command, prompt, if (copyable) copyLabels else null, copyResetAfter, index + 1)
            entry.output?.let { Output(it, "$outputLabel ${index + 1}") }
        }
    }
}

@Composable
private fun Command(command: String, prompt: String, copyLabels: CfCopyLabels?, copyResetAfter: Duration, number: Int) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val style = codeStyle(metrics.fontSm.small)
    Row(
        Modifier
            .fillMaxWidth()
            .background(colors.surfaceMuted.copy(alpha = 0.54f))
            .padding(start = metrics.space4, end = metrics.space2),
        Arrangement.spacedBy(metrics.space2),
    ) {
        val text = Modifier.padding(vertical = metrics.space3)
        Text(
            prompt,
            text.clearAndSetSemantics {},
            colors.accent,
            style = style.copy(fontWeight = CfConstants.fontWeightBold),
        )
        SelectionContainer(Modifier.weight(1f)) {
            Text(highlightCode(command, remember(command) { cfTokenizeBash(command) }), text, colors.textStrong, style = style)
        }
        copyLabels?.let { CodeCopyButton(command, it, copyResetAfter, "${it.copy} $number") }
    }
}

@Composable
private fun Output(output: String, label: String) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Box(
        Modifier
            .fillMaxWidth()
            .background(colors.canvas)
            .drawBehind {
                val dash = PathEffect.dashPathEffect(floatArrayOf(3.dp.toPx(), 3.dp.toPx()))
                drawLine(colors.border, Offset.Zero, Offset(size.width, 0f), 1.dp.toPx(), pathEffect = dash)
            }
            .scrollsToTheSide()
            .padding(metrics.space4, metrics.space3),
    ) {
        SelectionContainer {
            Text(
                terminalText(output),
                Modifier.semantics { paneTitle = label },
                colors.textMuted,
                softWrap = false,
                style = codeStyle(metrics.fontSm.small),
            )
        }
    }
}
