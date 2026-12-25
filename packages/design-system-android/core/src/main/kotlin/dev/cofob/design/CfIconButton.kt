package dev.cofob.design

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.IconButtonShapes
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

public enum class CfIconButtonSize { Xs, Sm, Md, Lg }

/** Meaning of a color. */
public enum class CfTone { Neutral, Accent, Info, Success, Warning, Danger }

/**
 * Button with an icon and without visible text. Use it where text has no space.
 *
 * @param label name for screen readers.
 * @param badge count at the corner. More than 99 shows as 99+, and 0 shows nothing.
 * @param dot a dot at the corner instead of a count.
 * @param badgeLabel what the badge means, for screen readers. The default is the count.
 * @param tooltip shows [label] on hover, on keyboard focus, and after a long press.
 */
@Composable
public fun CfIconButton(
    onClick: () -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    variant: CfButtonVariant = CfButtonVariant.Secondary,
    tone: CfTone = CfTone.Neutral,
    size: CfIconButtonSize = CfIconButtonSize.Md,
    enabled: Boolean = true,
    loading: Boolean = false,
    badge: Int = 0,
    dot: Boolean = false,
    badgeLabel: String? = null,
    tooltip: Boolean = false,
    content: @Composable () -> Unit,
) {
    val count = if (badge > 99) "99+" else "$badge"
    val shownBadge = if (dot) "" else count.takeIf { badge > 0 }
    val name = listOfNotNull(label, badgeLabel ?: shownBadge?.ifEmpty { null }.takeIf { shownBadge != null })
        .joinToString()
    val loadingText = stringResource(R.string.cf_loading)
    val props = IconButtonProps(
        onClick = { if (!loading) onClick() },
        variant = variant,
        tone = tone,
        size = size,
        enabled = enabled && LocalGroupEnabled.current,
        loading = loading,
        badge = shownBadge,
        content = content,
    )
    val named = modifier.semantics {
        contentDescription = name
        if (loading) {
            stateDescription = loadingText
            disabled()
        }
    }
    val button: @Composable () -> Unit = { CofobTheme.style.renderers.IconButton(props, named) }
    if (tooltip) TooltipArea(label, content = button) else button()
}

internal class IconButtonProps(
    val onClick: () -> Unit,
    val variant: CfButtonVariant,
    val tone: CfTone,
    val size: CfIconButtonSize,
    val enabled: Boolean,
    val loading: Boolean,
    /** Empty for a dot. */
    val badge: String?,
    val content: @Composable () -> Unit,
)

@Composable
internal fun CofobIconButton(props: IconButtonProps, modifier: Modifier) {
    val metrics = CofobTheme.metrics
    val (box, icon) = when (props.size) {
        CfIconButtonSize.Xs -> metrics.controlHeightXs to metrics.icon4
        CfIconButtonSize.Sm -> metrics.controlHeightSm to metrics.icon4
        CfIconButtonSize.Md -> metrics.controlHeightMd to metrics.icon5
        CfIconButtonSize.Lg -> metrics.controlHeightLg to metrics.icon6
    }
    CofobButtonFrame(
        onClick = props.onClick,
        colors = { iconButtonColors(props.variant, props.tone, highlighted = it) },
        enabled = props.enabled,
        loading = props.loading,
        modifier = modifier,
        size = Modifier.defaultMinSize(box, box),
        overlay = if (props.badge == null) Modifier else Modifier.cofobBadge(props.badge),
        textStyle = cfTextStyle(metrics.fontMd.small, CfConstants.fontWeightSemibold, lineHeight = 1f),
        radius = if (props.size == CfIconButtonSize.Xs) metrics.radiusSm else metrics.radiusMd,
    ) {
        if (props.loading) Spinner() else IconBox(icon, props.content)
    }
}

/** Gives an icon this size. Text keeps its size. */
@Composable
internal fun IconBox(size: Dp, content: @Composable () -> Unit) {
    val limit = with(LocalDensity.current) { size.toSp() }
    IconSlot(limit, content)
}

@Composable
private fun iconButtonColors(variant: CfButtonVariant, tone: CfTone, highlighted: Boolean): CofobButtonColors {
    val solid = variant == CfButtonVariant.Primary || variant == CfButtonVariant.Danger
    val base = buttonColors(
        if (variant == CfButtonVariant.Primary && tone == CfTone.Danger) CfButtonVariant.Danger else variant,
        highlighted,
    )
    return if (solid || tone == CfTone.Neutral) base else CofobButtonColors(base.container, base.border, toneColor(tone))
}

@Composable
@ReadOnlyComposable
internal fun toneColor(tone: CfTone): Color {
    val colors = CofobTheme.colors
    return when (tone) {
        CfTone.Neutral -> colors.textStrong
        CfTone.Accent -> colors.accent
        CfTone.Info -> colors.info
        CfTone.Success -> colors.success
        CfTone.Warning -> colors.warning
        CfTone.Danger -> colors.danger
    }
}

/** Draws the count or the dot over the corner of the button. */
@Composable
private fun Modifier.cofobBadge(badge: String): Modifier {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val measurer = rememberTextMeasurer()
    val fontSize = with(LocalDensity.current) { (11.dp * metrics.densityScale).coerceAtLeast(10.dp).toSp() }
    val style = cfTextStyle(fontSize, CfConstants.fontWeightBold, lineHeight = 1f).copy(color = colors.accentContrast, textDirection = TextDirection.Ltr)
    return drawWithContent {
        drawContent()
        val text = badge.ifEmpty { null }?.let { measurer.measure(it, style) }
        val height = if (text == null) 10.dp.toPx() * metrics.densityScale else metrics.icon4_5.toPx()
        val width = if (text == null) height else maxOf(height, text.size.width + height - 8.dp.toPx())
        val reach = (if (text == null) 4.dp else 8.dp).toPx()
        val left = if (layoutDirection == LayoutDirection.Rtl) -reach else size.width + reach - width
        val ring = 2.dp.toPx()
        drawRoundRect(
            colors.canvas,
            Offset(left - ring, -reach - ring),
            Size(width + 2 * ring, height + 2 * ring),
            CornerRadius(height),
        )
        drawRoundRect(colors.accent, Offset(left, -reach), Size(width, height), CornerRadius(height))
        text?.let {
            drawText(it, topLeft = Offset(left + (width - it.size.width) / 2, -reach + (height - it.size.height) / 2))
        }
    }
}

@Composable
internal fun SystemIconButton(props: IconButtonProps, modifier: Modifier) {
    val button: @Composable () -> Unit = { SystemIconButtonBody(props, modifier) }
    if (props.badge == null) {
        button()
    } else {
        BadgedBox(badge = { if (props.badge.isEmpty()) Badge() else Badge { Text(props.badge) } }) { button() }
    }
}

@Composable
private fun SystemIconButtonBody(props: IconButtonProps, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val comfortable = CofobTheme.density == CfDensity.Comfortable
    val (box, icon) = when (props.size) {
        CfIconButtonSize.Xs -> metrics.controlHeightXs to metrics.icon4
        CfIconButtonSize.Sm -> (if (comfortable) 32.dp else metrics.controlHeightSm) to metrics.icon5
        CfIconButtonSize.Md -> (if (comfortable) 40.dp else metrics.controlHeightMd) to metrics.icon6
        CfIconButtonSize.Lg -> (if (comfortable) 56.dp else metrics.controlHeightLg) to metrics.icon6
    }
    val attached = LocalAttachedButton.current
    val sized = modifier.minimumInteractiveComponentSize().size(
        width = if (attached?.vertical == false) maxOf(box, LocalMinimumInteractiveComponentSize.current) else box,
        height = if (attached?.vertical == true) maxOf(box, LocalMinimumInteractiveComponentSize.current) else box,
    )
    val shapes = attached?.systemShapes()?.let { IconButtonShapes(it.shape, it.pressedShape) }
        ?: IconButtonDefaults.shapes()
    val body: @Composable () -> Unit = {
        CompositionLocalProvider(LocalAttachedButton provides null) {
            if (props.loading) {
                CircularProgressIndicator(Modifier.size(icon), LocalContentColor.current, strokeWidth = 2.dp)
            } else {
                ProvideTextStyle(MaterialTheme.typography.labelLarge) { IconBox(icon, props.content) }
            }
        }
    }
    val content = if (props.tone == CfTone.Neutral) colors.textMuted else toneColor(props.tone)
    when (props.variant) {
        CfButtonVariant.Primary, CfButtonVariant.Danger -> {
            val danger = props.variant == CfButtonVariant.Danger || props.tone == CfTone.Danger
            val solid = IconButtonDefaults.filledIconButtonColors(
                if (danger) colors.dangerSolid else colors.accent,
                if (danger) colors.dangerContrast else colors.accentContrast,
            )
            FilledIconButton(props.onClick, shapes, sized, props.enabled, solid, content = body)
        }

        CfButtonVariant.Secondary -> OutlinedIconButton(
            props.onClick,
            shapes,
            sized,
            props.enabled,
            IconButtonDefaults.outlinedIconButtonColors(contentColor = content),
            BorderStroke(1.dp, if (props.enabled) colors.border else colors.border.copy(alpha = 0.5f)),
            content = body,
        )

        CfButtonVariant.Ghost -> IconButton(
            props.onClick,
            shapes,
            sized,
            props.enabled,
            IconButtonDefaults.iconButtonColors(contentColor = content),
            content = body,
        )
    }
}
