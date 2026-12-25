package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp

public enum class CfSkeletonVariant { Text, Rectangle, Circle }

/**
 * Placeholder while content loads. Set the size with [modifier]. Screen readers skip it, so say the state of the
 * loading at the element around it.
 */
@Composable
public fun CfSkeleton(modifier: Modifier = Modifier, variant: CfSkeletonVariant = CfSkeletonVariant.Rectangle) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val lineHeight = with(LocalDensity.current) { (LocalTextStyle.current.fontSize * 0.85f).toDp() }
    Spacer(
        modifier
            .defaultMinSize(minHeight = 16.dp * metrics.densityScale)
            .then(if (variant == CfSkeletonVariant.Text) Modifier.height(lineHeight) else Modifier)
            .pulse(from = 0.72f, durationMillis = 1800)
            .background(
                lerp(colors.surfaceMuted, colors.border, 0.72f),
                if (variant == CfSkeletonVariant.Circle) CircleShape else RoundedCornerShape(metrics.radiusMd),
            ),
    )
}
