package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.substring
import androidx.compose.ui.text.withLink
import androidx.compose.ui.text.withStyle
import dev.cofob.design.tokens.CfColors
import dev.cofob.design.tokens.CfConstants

/** Style of terminal output that the escape sequences set. A color is a number of the palette, or an RGB color. */
internal data class TerminalStyle(
    val foreground: TerminalColor? = null,
    val background: TerminalColor? = null,
    val bold: Boolean = false,
    val dim: Boolean = false,
    val italic: Boolean = false,
    val underline: Boolean = false,
    val strikethrough: Boolean = false,
    val inverse: Boolean = false,
    val concealed: Boolean = false,
)

internal sealed interface TerminalColor {
    /** One of the 16 colors of the theme. */
    data class Palette(val index: Int) : TerminalColor
    data class Rgb(val red: Int, val green: Int, val blue: Int) : TerminalColor
}

internal data class TerminalToken(val value: String, val style: TerminalStyle, val href: String?)

/**
 * Splits terminal output into tokens with styles and links. It removes the other escape sequences, and it does not
 * move a cursor.
 */
internal fun tokenizeTerminalOutput(source: String): List<TerminalToken> = TerminalTokenizer(source).read()

/** The output with the colors of the theme. */
@Composable
internal fun terminalText(output: String): AnnotatedString {
    val colors = CofobTheme.colors
    return remember(output, colors) {
        buildAnnotatedString {
            for (token in tokenizeTerminalOutput(output)) {
                val style = spanStyle(token.style, colors)
                if (token.href == null) {
                    withStyle(style) { append(token.value) }
                } else {
                    val linkStyle = style.copy(textDecoration = TextDecoration.Underline)
                    withLink(LinkAnnotation.Url(token.href, TextLinkStyles(linkStyle))) { append(token.value) }
                }
            }
        }
    }
}

private fun spanStyle(style: TerminalStyle, colors: CfColors): SpanStyle {
    var foreground = style.foreground?.toColor(colors.terminalForegrounds)
    var background = style.background?.toColor(colors.terminalBackgrounds)
    if (style.inverse) {
        val previous = foreground
        foreground = background ?: colors.canvas
        background = previous ?: colors.textMuted
    }
    if (style.dim) foreground = (foreground ?: colors.textMuted).copy(alpha = 0.82f)
    if (style.concealed) foreground = Color.Transparent
    val lines = listOfNotNull(
        TextDecoration.Underline.takeIf { style.underline },
        TextDecoration.LineThrough.takeIf { style.strikethrough },
    )
    return SpanStyle(
        color = foreground ?: Color.Unspecified,
        background = background ?: Color.Unspecified,
        fontWeight = if (style.bold) CfConstants.fontWeightBold else null,
        fontStyle = if (style.italic) FontStyle.Italic else null,
        textDecoration = if (lines.isEmpty()) null else TextDecoration.combine(lines),
    )
}

private fun TerminalColor.toColor(palette: List<Color>): Color = when (this) {
    is TerminalColor.Palette -> palette[index]
    is TerminalColor.Rgb -> Color(red, green, blue)
}

private val CfColors.terminalForegrounds
    get() = listOf(
        terminalForeground0, terminalForeground1, terminalForeground2, terminalForeground3,
        terminalForeground4, terminalForeground5, terminalForeground6, terminalForeground7,
        terminalForeground8, terminalForeground9, terminalForeground10, terminalForeground11,
        terminalForeground12, terminalForeground13, terminalForeground14, terminalForeground15,
    )

private val CfColors.terminalBackgrounds
    get() = listOf(
        terminalBackground0, terminalBackground1, terminalBackground2, terminalBackground3,
        terminalBackground4, terminalBackground5, terminalBackground6, terminalBackground7,
        terminalBackground8, terminalBackground9, terminalBackground10, terminalBackground11,
        terminalBackground12, terminalBackground13, terminalBackground14, terminalBackground15,
    )

/** A color of the table with 256 colors. */
private fun indexedColor(index: Int?): TerminalColor? = when (index) {
    in 0..15 -> TerminalColor.Palette(index!!)
    in 16..231 -> {
        val cube = index!! - 16
        TerminalColor.Rgb(CubeLevels[cube / 36], CubeLevels[cube % 36 / 6], CubeLevels[cube % 6])
    }
    in 232..255 -> (8 + (index!! - 232) * 10).let { TerminalColor.Rgb(it, it, it) }
    else -> null
}

private val CubeLevels = listOf(0, 95, 135, 175, 215, 255)

private fun rgbColor(channels: List<Int?>): TerminalColor? {
    if (channels.size != 3 || channels.any { it !in 0..255 }) return null
    return TerminalColor.Rgb(channels[0]!!, channels[1]!!, channels[2]!!)
}

private class TerminalTokenizer(private val source: String) {
    private val tokens = mutableListOf<TerminalToken>()
    private var style = TerminalStyle()
    private var href: String? = null

    /** A search for the end of a string does not read again a part without an end. */
    private var noBellBefore = 0
    private var noTerminatorBefore = 0

    fun read(): List<TerminalToken> {
        var index = 0
        while (index < source.length) {
            val control = (index until source.length).firstOrNull { source[it] in Controls } ?: source.length
            append(source.substring(index, control))
            index = if (control < source.length) skipControl(control) else control
        }
        return tokens
    }

    private fun append(value: String) {
        val text = value.filter { it == '\t' || it == '\n' || it == '\r' || !it.isISOControl() }
        if (text.isEmpty()) return
        val last = tokens.lastOrNull()
        if (last != null && last.style == style && last.href == href) {
            tokens[tokens.lastIndex] = last.copy(value = last.value + text)
        } else {
            tokens += TerminalToken(text, style, href)
        }
    }

    /** Reads the sequence at [control] and returns the index after it. */
    private fun skipControl(control: Int): Int {
        val marker = source[control]
        val next = source.getOrNull(control + 1)
        val escape = marker == Escape
        val body = if (escape) control + 2 else control + 1
        return when {
            marker == Csi || escape && next == '[' -> {
                val (end, complete) = sequenceEnd(body, '@')
                if (complete && source[end - 1] == 'm') applyGraphics(source.substring(body, end - 1))
                end
            }
            marker == Osc || escape && next == ']' -> {
                val (content, end) = stringEnd(body, bell = true) ?: return body
                readLink(source.substring(body, content))
                end
            }
            marker in StringControls || escape && next != null && next in "P^_X" ->
                stringEnd(body, bell = false)?.second ?: body
            escape -> sequenceEnd(control + 1, '0').first
            else -> control + 1
        }
    }

    /** The index after a sequence, and whether the sequence has its last character. */
    private fun sequenceEnd(start: Int, firstFinal: Char): Pair<Int, Boolean> {
        var index = start
        while (index < source.length) {
            if (source[index] in firstFinal..'~') return index + 1 to true
            if (source[index] !in ' '..'?') break
            index++
        }
        return index to false
    }

    /** The end of the content of a string, and the index after its terminator. */
    private fun stringEnd(start: Int, bell: Boolean): Pair<Int, Int>? {
        if (start < if (bell) noBellBefore else noTerminatorBefore) return null
        var index = start
        while (index < source.length) {
            val character = source[index]
            if (character == StringTerminator || bell && character == Bell) return index to index + 1
            if (character == Escape) {
                if (source.getOrNull(index + 1) == '\\') return index to index + 2
                break
            }
            index++
        }
        if (bell) noBellBefore = index else noTerminatorBefore = index
        return null
    }

    private fun readLink(payload: String) {
        if (!payload.startsWith("8;")) return
        val separator = payload.indexOf(';', 2)
        if (separator < 0) return
        val url = payload.substring(separator + 1)
        val safe = url.none { it <= ' ' || it == '\u007f' } && SafeUrl.containsMatchIn(url)
        href = url.takeIf { safe }
    }

    private fun applyGraphics(parameters: String) {
        // Other sequences, for example `CSI > 4 ; 2 m`, end with the same character.
        if (parameters.any { !it.isAsciiDigit() && it != ':' && it != ';' }) return
        val groups = parameters.split(";")
        var index = 0
        while (index < groups.size) {
            val group = groups[index]
            if (':' in group) {
                applyParts(group.split(":"))
            } else {
                val code = if (group.isEmpty()) 0 else group.toIntOrNull()
                if (code == 38 || code == 48 || code == 58) {
                    val numbers = groups.drop(index + 1).map { it.toIntOrNull() }
                    when (numbers.firstOrNull()) {
                        5 -> setColor(code, indexedColor(numbers.getOrNull(1))).also { index += 2 }
                        2 -> setColor(code, rgbColor(numbers.drop(1).take(3))).also { index += 4 }
                    }
                } else if (code != null) {
                    applyCode(code)
                }
            }
            index++
        }
    }

    /** `4:3` is a curly underline, and `38:2::1:2:3` a color. */
    private fun applyParts(parts: List<String>) {
        val numbers = parts.drop(1).map { it.toIntOrNull() }
        when (val code = parts.first().ifEmpty { "0" }.toIntOrNull()) {
            4 -> if (numbers.first() in 0..5) style = style.copy(underline = numbers.first() != 0)
            38, 48, 58 -> when (numbers.first()) {
                5 -> setColor(code, indexedColor(numbers.getOrNull(1)))
                2 -> if (numbers.size >= 4) setColor(code, rgbColor(numbers.takeLast(3)))
            }
            null -> Unit
            else -> applyCode(code)
        }
    }

    private fun setColor(code: Int, color: TerminalColor?) {
        if (color == null) return
        if (code == 38) style = style.copy(foreground = color)
        if (code == 48) style = style.copy(background = color)
    }

    private fun applyCode(code: Int) {
        style = when (code) {
            0 -> TerminalStyle()
            1 -> style.copy(bold = true)
            2 -> style.copy(dim = true)
            3 -> style.copy(italic = true)
            4, 21 -> style.copy(underline = true)
            7 -> style.copy(inverse = true)
            8 -> style.copy(concealed = true)
            9 -> style.copy(strikethrough = true)
            22 -> style.copy(bold = false, dim = false)
            23 -> style.copy(italic = false)
            24 -> style.copy(underline = false)
            27 -> style.copy(inverse = false)
            28 -> style.copy(concealed = false)
            29 -> style.copy(strikethrough = false)
            in 30..37 -> style.copy(foreground = TerminalColor.Palette(code - 30))
            39 -> style.copy(foreground = null)
            in 40..47 -> style.copy(background = TerminalColor.Palette(code - 40))
            49 -> style.copy(background = null)
            in 90..97 -> style.copy(foreground = TerminalColor.Palette(code - 82))
            in 100..107 -> style.copy(background = TerminalColor.Palette(code - 92))
            else -> style
        }
    }

    private companion object {
        const val Escape = '\u001b'
        const val Bell = '\u0007'
        const val Csi = '\u009b'
        const val Osc = '\u009d'
        const val StringTerminator = '\u009c'
        const val StringControls = "\u0090\u0098\u009e\u009f"
        const val Controls = "$Escape$Csi$Osc$StringControls"
        val SafeUrl = Regex("^(https?:|mailto:)", RegexOption.IGNORE_CASE)
    }
}

private fun Char.isAsciiDigit() = this in '0'..'9'
