package dev.cofob.design.gallery

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import dev.cofob.design.CofobTheme

/** The list of pages, or one [page]. */
@Composable
fun Gallery(page: Page?, onPageChange: (Page?) -> Unit, settings: @Composable ColumnScope.() -> Unit) {
    val metrics = CofobTheme.metrics
    BackHandler(enabled = page != null) { onPageChange(null) }
    Scaffold { insets ->
        Column(
            Modifier
                .consumeWindowInsets(insets)
                .padding(top = insets.calculateTopPadding())
                .verticalScroll(rememberScrollState())
                .padding(bottom = insets.calculateBottomPadding())
                .padding(metrics.space4),
            verticalArrangement = Arrangement.spacedBy(metrics.space6),
        ) {
            Text(
                page?.title ?: "Components",
                Modifier.semantics { heading() },
                style = MaterialTheme.typography.headlineMedium,
            )
            Column(verticalArrangement = Arrangement.spacedBy(metrics.space2), content = settings)
            if (page == null) {
                Column {
                    pages.forEach {
                        Text(
                            it.title,
                            Modifier
                                .fillMaxWidth()
                                .clickable { onPageChange(it) }
                                .heightIn(min = 48.dp)
                                .wrapContentHeight(),
                        )
                    }
                }
            } else {
                PageContent(page)
            }
        }
    }
}

@Composable
fun PageContent(page: Page) {
    val metrics = CofobTheme.metrics
    Column(verticalArrangement = Arrangement.spacedBy(metrics.space6)) {
        page.examples.forEach { example ->
            Column(verticalArrangement = Arrangement.spacedBy(metrics.space2)) {
                Text(
                    example.title,
                    Modifier.semantics { heading() },
                    style = MaterialTheme.typography.titleMediumEmphasized,
                )
                Column(
                    Modifier
                        .fillMaxWidth()
                        .border(1.dp, CofobTheme.colors.border, RoundedCornerShape(metrics.radiusLg))
                        .padding(metrics.space4),
                    content = { example.content() },
                )
            }
        }
    }
}

@Composable
fun <T> Choice(options: List<T>, selected: T, onSelect: (T) -> Unit) {
    SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
        options.forEachIndexed { index, option ->
            SegmentedButton(
                selected = option == selected,
                onClick = { onSelect(option) },
                shape = SegmentedButtonDefaults.itemShape(index, options.size),
                icon = {},
            ) {
                Text(option.toString(), overflow = TextOverflow.Ellipsis, maxLines = 1)
            }
        }
    }
}
