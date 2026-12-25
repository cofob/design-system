package dev.cofob.design

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier

/** A part of a [CfAccordion]. */
@Immutable
public class CfAccordionItem(
    public val id: String,
    public val heading: String,
    public val content: @Composable () -> Unit,
) {
    public constructor(id: String, heading: String, text: String) : this(id, heading, { Text(text) })
}

/**
 * Headings that show and hide their content.
 *
 * @param initiallyOpen ids of the items that are open at first.
 * @param multiple more than one item can be open.
 */
@Composable
public fun CfAccordion(
    items: List<CfAccordionItem>,
    modifier: Modifier = Modifier,
    initiallyOpen: Set<String> = emptySet(),
    multiple: Boolean = false,
) {
    var open by rememberSaveable(stateSaver = listSaver({ it.toList() }, { it.toSet() })) {
        mutableStateOf(initiallyOpen)
    }
    CfAccordion(items, open, { open = it }, modifier, multiple)
}

/** [CfAccordion] with its state in the app. */
@Composable
public fun CfAccordion(
    items: List<CfAccordionItem>,
    open: Set<String>,
    onOpenChange: (Set<String>) -> Unit,
    modifier: Modifier = Modifier,
    multiple: Boolean = false,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Column(modifier.fillMaxWidth()) {
        HorizontalDivider(color = colors.border)
        items.forEach { item ->
            key(item.id) {
                DisclosureItem(
                    open = item.id in open,
                    onOpenChange = {
                        onOpenChange(
                            when {
                                !it -> open - item.id
                                multiple -> open + item.id
                                else -> setOf(item.id)
                            },
                        )
                    },
                    heading = item.heading,
                    animate = true,
                ) {
                    Box(Modifier.fillMaxWidth().padding(bottom = metrics.space4)) { item.content() }
                }
                HorizontalDivider(color = colors.border)
            }
        }
    }
}
