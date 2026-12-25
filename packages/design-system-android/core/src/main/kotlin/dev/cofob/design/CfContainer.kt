package dev.cofob.design

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import dev.cofob.design.tokens.CfConstants

public enum class CfContainerSize { Narrow, Default, Wide, Full }

/** Centers the content of a screen and limits its width. Use [CfContainerSize.Narrow] for forms and settings. */
@Composable
public fun CfContainer(
    modifier: Modifier = Modifier,
    size: CfContainerSize = CfContainerSize.Default,
    content: @Composable ColumnScope.() -> Unit,
) {
    val width = when (size) {
        CfContainerSize.Narrow -> Modifier.widthIn(max = CfConstants.contentNarrow)
        CfContainerSize.Default -> Modifier.widthIn(max = CfConstants.contentDefault)
        CfContainerSize.Wide -> Modifier.widthIn(max = CfConstants.contentWide)
        CfContainerSize.Full -> Modifier
    }
    val margin = if (size == CfContainerSize.Full) Modifier else Modifier.padding(horizontal = CofobTheme.metrics.space4)
    Box(modifier.fillMaxWidth(), Alignment.TopCenter) {
        Column(margin.then(width).fillMaxWidth(), content = content)
    }
}
