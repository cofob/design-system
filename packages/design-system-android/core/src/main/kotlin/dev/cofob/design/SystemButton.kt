package dev.cofob.design

import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
internal fun SystemButton(props: ButtonProps, modifier: Modifier) {
    val height = systemButtonHeight(props.size)
    val attached = LocalAttachedButton.current
    val sized = modifier.attachedTargetSize(attached).heightIn(min = height)
    val shapes = attached?.systemShapes() ?: ButtonDefaults.shapesFor(height)
    val padding = ButtonDefaults.contentPaddingFor(height, props.leading != null || props.loading, props.trailing != null)
    val body: @Composable RowScope.() -> Unit = {
        ProvideTextStyle(ButtonDefaults.textStyleFor(height)) {
            val icon = ButtonDefaults.iconSizeFor(height)
            val gap = ButtonDefaults.iconSpacingFor(height)
            if (props.loading) {
                CircularProgressIndicator(Modifier.size(icon), LocalContentColor.current, strokeWidth = 2.dp)
                Spacer(Modifier.width(gap))
            }
            props.leading?.let {
                IconSlot(icon.value.sp, content = it)
                Spacer(Modifier.width(gap))
            }
            props.content(this)
            props.trailing?.let {
                Spacer(Modifier.width(gap))
                IconSlot(icon.value.sp, content = it)
            }
        }
    }
    when (props.variant) {
        CfButtonVariant.Primary ->
            Button(props.onClick, shapes, sized, props.enabled, contentPadding = padding, content = body)

        CfButtonVariant.Secondary ->
            OutlinedButton(props.onClick, shapes, sized, props.enabled, contentPadding = padding, content = body)

        CfButtonVariant.Ghost ->
            TextButton(props.onClick, shapes, sized, props.enabled, contentPadding = padding, content = body)

        CfButtonVariant.Danger -> {
            val colors = CofobTheme.colors
            Button(
                props.onClick,
                shapes,
                sized,
                props.enabled,
                colors = ButtonDefaults.buttonColors(colors.dangerSolid, colors.dangerContrast),
                contentPadding = padding,
                content = body,
            )
        }
    }
}

/** The heights of Material, or the control heights of cofob in the smaller densities. */
@Composable
private fun systemButtonHeight(size: CfSize): Dp {
    val metrics = CofobTheme.metrics
    val comfortable = CofobTheme.density == CfDensity.Comfortable
    return when (size) {
        CfSize.Sm -> if (comfortable) ButtonDefaults.ExtraSmallContainerHeight else metrics.controlHeightSm
        CfSize.Md -> if (comfortable) ButtonDefaults.MinHeight else metrics.controlHeightMd
        CfSize.Lg -> if (comfortable) ButtonDefaults.MediumContainerHeight else metrics.controlHeightLg
    }
}
