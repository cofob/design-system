package dev.cofob.design

import androidx.compose.foundation.layout.RowScope
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription

public enum class CfButtonVariant { Primary, Secondary, Ghost, Danger }

/**
 * Button for an action.
 *
 * Use one primary button in each view, secondary for the others, and danger to delete.
 *
 * @param loading shows a spinner and ignores clicks. The button keeps the focus.
 */
@Composable
public fun CfButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: CfButtonVariant = CfButtonVariant.Primary,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    loading: Boolean = false,
    leading: (@Composable () -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null,
    content: @Composable RowScope.() -> Unit,
) {
    val state = if (loading) {
        val description = stringResource(R.string.cf_loading)
        Modifier.semantics {
            stateDescription = description
            disabled()
        }
    } else {
        Modifier
    }
    CofobTheme.style.renderers.Button(
        ButtonProps(
            onClick = { if (!loading) onClick() },
            variant = variant,
            size = size,
            enabled = enabled && LocalGroupEnabled.current,
            loading = loading,
            leading = leading,
            trailing = trailing,
            content = content,
        ),
        modifier.then(state),
    )
}

internal class ButtonProps(
    val onClick: () -> Unit,
    val variant: CfButtonVariant,
    val size: CfSize,
    val enabled: Boolean,
    val loading: Boolean,
    val leading: (@Composable () -> Unit)?,
    val trailing: (@Composable () -> Unit)?,
    val content: @Composable RowScope.() -> Unit,
)
