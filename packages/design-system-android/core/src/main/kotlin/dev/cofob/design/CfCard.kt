package dev.cofob.design

import androidx.compose.foundation.Indication
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.dropShadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.shadow.Shadow
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.DpOffset
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import dev.cofob.design.tokens.CfShadow

public enum class CfCardVariant { Default, Elevated, Outlined }

public enum class CfCardPadding { None, Sm, Md, Lg }

/**
 * Box for content that belongs together.
 *
 * @param onClick makes the card one button. Do not put other buttons in it.
 */
@Composable
public fun CfCard(
    modifier: Modifier = Modifier,
    variant: CfCardVariant = CfCardVariant.Default,
    padding: CfCardPadding = CfCardPadding.Md,
    onClick: (() -> Unit)? = null,
    header: (@Composable ColumnScope.() -> Unit)? = null,
    footer: (@Composable ColumnScope.() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusXl)
    val interactionSource = remember { MutableInteractionSource() }
    val highlighted = interactionSource.isHighlighted()
    val space = when (padding) {
        CfCardPadding.None -> 0.dp
        CfCardPadding.Sm -> metrics.space3
        CfCardPadding.Md -> metrics.space5
        CfCardPadding.Lg -> metrics.space8
    }
    val shadow = if (variant == CfCardVariant.Elevated) shadowMd() else shadowXs()
    val border = when {
        variant == CfCardVariant.Elevated -> Color.Transparent
        variant == CfCardVariant.Outlined || highlighted -> colors.borderStrong
        else -> colors.border
    }
    val container = when {
        highlighted -> colors.surfaceMuted
        variant == CfCardVariant.Outlined -> Color.Transparent
        else -> colors.surfaceRaised
    }
    val click = if (onClick == null) {
        Modifier
    } else {
        Modifier
            .focusRing(interactionSource, metrics.radiusXl)
            .clip(shape)
            .clickable(interactionSource, clickIndication(), role = Role.Button, onClick = onClick)
    }
    Column(
        modifier
            .then(if (variant == CfCardVariant.Outlined) Modifier else Modifier.shadows(shadow, shape))
            .then(click)
            .background(container, shape)
            .border(1.dp, border, shape)
            .clip(shape)
            .padding(space),
        if (header != null || footer != null) Arrangement.spacedBy(space) else Arrangement.Top,
    ) {
        header?.invoke(this)
        content()
        footer?.invoke(this)
    }
}

/** Pressed or under the pointer. */
@Composable
internal fun InteractionSource.isHighlighted(): Boolean {
    val pressed by collectIsPressedAsState()
    val hovered by collectIsHoveredAsState()
    return pressed || hovered
}

/** The cofob style changes the colors instead. */
@Composable
@ReadOnlyComposable
internal fun clickIndication(): Indication? =
    if (CofobTheme.style == CfStyle.Cofob) null else LocalIndication.current

@Composable
@ReadOnlyComposable
internal fun shadowXs(): List<CfShadow> =
    if (LocalCfDark.current) CfConstants.shadowXsDark else CfConstants.shadowXsLight

@Composable
@ReadOnlyComposable
internal fun shadowSm(): List<CfShadow> =
    if (LocalCfDark.current) CfConstants.shadowSmDark else CfConstants.shadowSmLight

@Composable
@ReadOnlyComposable
internal fun shadowMd(): List<CfShadow> =
    if (LocalCfDark.current) CfConstants.shadowMdDark else CfConstants.shadowMdLight

@Composable
@ReadOnlyComposable
internal fun shadowLg(): List<CfShadow> =
    if (LocalCfDark.current) CfConstants.shadowLgDark else CfConstants.shadowLgLight

internal fun Modifier.shadows(layers: List<CfShadow>, shape: Shape): Modifier =
    layers.fold(this) { modifier, layer ->
        modifier.dropShadow(shape, Shadow(layer.blur, layer.color, offset = DpOffset(layer.x, layer.y)))
    }
