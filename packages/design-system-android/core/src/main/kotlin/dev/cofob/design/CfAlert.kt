package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

public enum class CfAlertVariant { Default, Banner }

/**
 * Message about a state of the page. Screen readers say it when it appears. For the result of an action, use a toast.
 *
 * @param variant a banner has no rounded corners. Put it at the top of a page.
 * @param onDismiss shows a button that closes the message.
 * @param dismissLabel name of the button for screen readers.
 */
@Composable
public fun CfAlert(
    modifier: Modifier = Modifier,
    title: String? = null,
    tone: CfTone = CfTone.Info,
    variant: CfAlertVariant = CfAlertVariant.Default,
    icon: (@Composable () -> Unit)? = null,
    onDismiss: (() -> Unit)? = null,
    dismissLabel: String = stringResource(R.string.cf_dismiss),
    content: @Composable ColumnScope.() -> Unit,
) {
    val metrics = CofobTheme.metrics
    val color = if (tone == CfTone.Neutral) CofobTheme.colors.text else toneColor(tone)
    val shape = if (variant == CfAlertVariant.Banner) RectangleShape else RoundedCornerShape(metrics.radiusLg)
    Row(
        modifier
            .fillMaxWidth()
            .semantics { liveRegion = if (tone == CfTone.Danger) LiveRegionMode.Assertive else LiveRegionMode.Polite }
            .background(toneSurface(tone), shape)
            .border(1.dp, toneBorder(tone), shape)
            .padding(horizontal = metrics.space4, vertical = metrics.space3),
        Arrangement.spacedBy(metrics.space3),
    ) {
        CompositionLocalProvider(LocalContentColor provides color) {
            val line = Modifier.height(with(LocalDensity.current) { (metrics.fontMd.small * metrics.lineHeightNormal).toDp() })
            icon?.let { Box(line, Alignment.Center) { IconBox(metrics.icon4_5, it) } }
            Column(Modifier.weight(1f), Arrangement.spacedBy(metrics.space1)) {
                title?.let { Text(it, fontWeight = CfConstants.fontWeightSemibold) }
                content()
            }
            onDismiss?.let {
                Box(line, Alignment.Center) {
                    FieldButton(FieldAction(CfIcons.X, dismissLabel, onClick = it), CfSize.Sm, true, tint = color)
                }
            }
        }
    }
}
