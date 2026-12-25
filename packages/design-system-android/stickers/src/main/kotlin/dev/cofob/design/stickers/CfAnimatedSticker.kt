package dev.cofob.design.stickers

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfInlineEmoji
import dev.cofob.design.CfSize
import dev.cofob.design.CfSwitch
import dev.cofob.design.CofobTheme

/**
 * An animated sticker or emoji. The files are on `https://sticks.cfb.wtf`.
 *
 * @param src address of a TGS file or of an animated WebP file.
 * @param firstFrameSrc address of a picture that is visible until the animation is there, and when it does not play.
 */
@Immutable
public class CfAnimatedStickerModel(public val src: String, public val firstFrameSrc: String? = null)

public enum class CfStickerPlayback {
    Auto,

    /** Shows only the first frame. */
    Static,
}

/** The setting for all stickers and emoji. The application saves it. */
public object CfAnimatedStickers {
    public var enabled: Boolean by mutableStateOf(true)
}

/**
 * Animated sticker. It shows the first frame if the user removed the animations in the settings of the device or turned off
 * [CfAnimatedStickers].
 *
 * @param contentDescription null if the sticker is only a decoration.
 * @param placeholder picture until the first frame is there.
 */
@Composable
public fun CfAnimatedSticker(
    sticker: CfAnimatedStickerModel,
    contentDescription: String?,
    modifier: Modifier = Modifier,
    playback: CfStickerPlayback = CfStickerPlayback.Auto,
    placeholder: Painter? = null,
) {
    val size = (LocalWindowInfo.current.containerDpSize.width * 0.32f).coerceIn(128.dp, 160.dp)
    Image(
        stickerPainter(sticker, playback) ?: placeholder ?: Empty,
        contentDescription,
        modifier.size(size * CofobTheme.metrics.densityScale),
        contentScale = ContentScale.Fit,
    )
}

/**
 * Animated emoji of the size of the text around it. To put it into a text, use `cfEmojiContent`.
 *
 * @param contentDescription null if the emoji is only a decoration, or if the text already has its name.
 * @param tint for an emoji of one color, the color of the text.
 */
@Composable
public fun CfAnimatedEmoji(
    emoji: CfAnimatedStickerModel,
    contentDescription: String?,
    modifier: Modifier = Modifier,
    playback: CfStickerPlayback = CfStickerPlayback.Auto,
    tint: Color = Color.Unspecified,
) {
    CfInlineEmoji(stickerPainter(emoji, playback) ?: Empty, contentDescription, modifier, tint)
}

private val Empty = ColorPainter(Color.Transparent)

/** Switch for [CfAnimatedStickers], or for a setting of the application. */
@Composable
public fun CfAnimatedStickerToggle(
    modifier: Modifier = Modifier,
    label: String = stringResource(R.string.cf_animated_stickers),
    size: CfSize = CfSize.Md,
    description: String? = null,
    enabled: Boolean = CfAnimatedStickers.enabled,
    onEnabledChange: (Boolean) -> Unit = { CfAnimatedStickers.enabled = it },
) {
    CfSwitch(enabled, onEnabledChange, label, modifier, size, description = description)
}
