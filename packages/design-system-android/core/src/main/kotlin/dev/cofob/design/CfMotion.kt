package dev.cofob.design

import android.animation.ValueAnimator
import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import dev.cofob.design.tokens.CfConstants

/**
 * The animations of the current theme, see [CofobTheme.motion].
 *
 * @property enabled false if the app or the device has no animations. All changes are immediate then.
 */
@Immutable
public class CfMotion internal constructor(public val enabled: Boolean) {
    /** For a change of the place, the size, or the shape. */
    public fun <T> spatial(): FiniteAnimationSpec<T> = if (enabled) spring(0.82f, 420f) else snap()

    /** For a small part, for example a mark or a pressed button. */
    public fun <T> spatialFast(): FiniteAnimationSpec<T> = if (enabled) spring(0.7f, 900f) else snap()

    /** For a page or another large surface. It does not go too far. */
    public fun <T> spatialLarge(): FiniteAnimationSpec<T> = if (enabled) spring(1f, 380f) else snap()

    /** For a change of the color or the opacity. */
    public fun <T> effects(): FiniteAnimationSpec<T> =
        if (enabled) tween(CfConstants.durationNormal, easing = CfConstants.easeStandard) else snap()

    /** Slower than [effects], for example for the progress of a task. */
    public fun <T> effectsSlow(): FiniteAnimationSpec<T> =
        if (enabled) tween(CfConstants.durationSlow, easing = CfConstants.easeStandard) else snap()
}

/** People can remove the animations in the settings of the device. */
internal fun cfMotion(enabled: Boolean) = CfMotion(enabled && ValueAnimator.areAnimatorsEnabled())

internal val LocalCfMotion = staticCompositionLocalOf { CfMotion(true) }
