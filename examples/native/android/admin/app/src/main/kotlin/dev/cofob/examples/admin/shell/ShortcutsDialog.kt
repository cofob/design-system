package dev.cofob.examples.admin.shell

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import dev.cofob.design.CfDescription
import dev.cofob.design.CfDescriptionList
import dev.cofob.design.CfDialog
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.CfKbd
import dev.cofob.design.CofobTheme
import dev.cofob.examples.admin.Shortcut
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.generalShortcuts
import dev.cofob.examples.admin.pageShortcuts

@Composable
fun ShortcutsDialog(onClose: () -> Unit) = CfDialog(onClose, "Keyboard shortcuts") {
    Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space5)) {
        ShortcutList("General", generalShortcuts)
        ShortcutList("Pages", pageShortcuts)
    }
}

@Composable
private fun ShortcutList(title: String, shortcuts: List<Shortcut>) {
    Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
        CfHeading(title, level = 3, size = CfHeadingSize.Sm)
        CfDescriptionList(
            shortcuts.map { shortcut ->
                CfDescription(shortcut.label) {
                    CfKbd(*shortcut.keys.toTypedArray(), separator = if (shortcut.modifiers == 0) "then" else "+")
                }
            },
            sideBySide = true,
            alignEnd = true,
            divided = true,
        )
    }
}
