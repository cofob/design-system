package dev.cofob.design.gallery

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfDensity
import dev.cofob.design.CfOption
import dev.cofob.design.CfSegmentedControl
import dev.cofob.design.CfSize
import dev.cofob.design.CfStyle
import dev.cofob.design.CofobTheme

/** The theme that people choose in the bar. */
class ThemeChoice(system: Boolean, mode: CfColorMode, density: CfDensity) {
    var system by mutableStateOf(system)
    var mode by mutableStateOf(mode)
    var density by mutableStateOf(density)

    val style: CfStyle get() = if (system) CfStyle.System else CfStyle.Cofob
}

@Composable
fun rememberThemeChoice(create: () -> ThemeChoice): ThemeChoice {
    val saver = listSaver<ThemeChoice, Any>(
        { listOf(it.system, it.mode, it.density) },
        { (system, mode, density) -> ThemeChoice(system as Boolean, mode as CfColorMode, density as CfDensity) },
    )
    return rememberSaveable(saver = saver, init = create)
}

/** @param compact the controls are in one line without labels. */
@Composable
fun ThemeControls(theme: ThemeChoice, compact: Boolean) {
    val space = CofobTheme.metrics.space3
    val controls = @Composable {
        Control("Style", listOf(false to "Cofob", true to "System"), theme.system, compact) { theme.system = it }
        Control("Theme", CfColorMode.entries.map { it to it.name }, theme.mode, compact) { theme.mode = it }
        Control("Density", CfDensity.entries.map { it to it.name }, theme.density, compact) { theme.density = it }
    }
    if (compact) {
        Row(horizontalArrangement = Arrangement.spacedBy(space), verticalAlignment = Alignment.CenterVertically) { controls() }
    } else {
        Column(verticalArrangement = Arrangement.spacedBy(space)) { controls() }
    }
}

@Composable
private fun <T : Any> Control(label: String, options: List<Pair<T, String>>, selected: T, compact: Boolean, onChange: (T) -> Unit) {
    CfSegmentedControl(
        options.map { (value, name) -> CfOption(value, name) },
        selected,
        onChange,
        label,
        labelHidden = compact,
        fullWidth = !compact,
        size = CfSize.Sm,
    )
}
