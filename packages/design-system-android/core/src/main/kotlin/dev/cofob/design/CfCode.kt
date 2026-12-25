package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.TextUnit
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds

/**
 * Command, file name, or value. For code in a sentence, use [CfTypography.code].
 *
 * @param copyable a click copies [copyValue].
 * @param copyLabel action for screen readers.
 */
@Composable
public fun CfCode(
    text: String,
    modifier: Modifier = Modifier,
    copyable: Boolean = false,
    copyValue: String = text,
    copyLabel: String = stringResource(R.string.cf_copy),
    copiedLabel: String = stringResource(R.string.cf_copied_message),
    copyErrorLabel: String = stringResource(R.string.cf_copy_error_message),
    copyResetAfter: Duration = 1800.milliseconds,
    onCopyStateChange: (CfCopyState) -> Unit = {},
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusXs)
    val padding = PaddingValues(horizontal = metrics.space1, vertical = metrics.space0_5)
    val style = LocalTextStyle.current.merge(fontFamily = FontFamily.Monospace)
        .let { it.copy(fontSize = it.fontSize * 0.9f, letterSpacing = TextUnit.Unspecified) }
    if (!copyable) {
        Text(text, modifier.background(colors.surfaceMuted, shape).padding(padding), style = style)
        return
    }
    val copier = rememberCopier(copyValue, copyResetAfter, onCopyStateChange)
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val background = if (pressed || hovered) colors.text.copy(alpha = 0.2f).compositeOver(colors.surfaceMuted) else colors.surfaceMuted
    Row(
        modifier
            .copySemantics(copier, copiedLabel, copyErrorLabel)
            .focusRing(interactionSource, metrics.radiusXs)
            .background(background, shape)
            .clickable(interactionSource, null, onClickLabel = copyLabel, role = Role.Button, onClick = copier::copy)
            .padding(padding),
        Arrangement.spacedBy(metrics.space1),
        Alignment.CenterVertically,
    ) {
        Text(text, Modifier.weight(1f, fill = false), style = style)
        CompositionLocalProvider(
            LocalTextStyle provides style,
            LocalContentColor provides copier.pick(colors.textMuted, colors.success, colors.danger),
        ) {
            TextSizedIcon { CopyIcon(copier.state) }
        }
    }
}
