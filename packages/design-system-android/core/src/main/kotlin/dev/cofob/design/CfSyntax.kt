package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.substring
import androidx.compose.ui.text.withStyle
import dev.cofob.design.tokens.CfColors
import dev.cofob.design.tokens.CfConstants

/** What a part of the code is. It selects the color. */
public enum class CfCodeTokenKind {
    Plain, Keyword, Function, Command, Option, String, Variable, Constant, Number, Operator, Comment
}

/** Part of the code with one color. */
public data class CfCodeToken(val value: String, val kind: CfCodeTokenKind = CfCodeTokenKind.Plain)

/** Splits code into tokens. Return null to show the code without colors. */
public fun interface CfCodeHighlighter {
    public fun highlight(code: String, language: String?): List<CfCodeToken>?
}

/** The code with the colors of the theme, or plain code when there are no tokens for all of the text. */
@Composable
internal fun highlightCode(code: String, tokens: List<CfCodeToken>?): AnnotatedString {
    val colors = CofobTheme.colors
    return remember(code, tokens, colors) {
        if (tokens == null || tokens.joinToString("") { it.value } != code) return@remember AnnotatedString(code)
        buildAnnotatedString {
            for (token in tokens) withStyle(tokenStyle(token.kind, colors)) { append(token.value) }
        }
    }
}

private fun tokenStyle(kind: CfCodeTokenKind, colors: CfColors): SpanStyle = when (kind) {
    CfCodeTokenKind.Plain -> SpanStyle()
    CfCodeTokenKind.Keyword -> SpanStyle(colors.syntaxKeyword)
    CfCodeTokenKind.Operator -> SpanStyle(colors.syntaxKeyword, fontWeight = CfConstants.fontWeightSemibold)
    CfCodeTokenKind.Function -> SpanStyle(colors.syntaxFunction)
    CfCodeTokenKind.Command -> SpanStyle(colors.syntaxFunction, fontWeight = CfConstants.fontWeightSemibold)
    CfCodeTokenKind.Option, CfCodeTokenKind.Number, CfCodeTokenKind.Constant -> SpanStyle(colors.syntaxConstant)
    CfCodeTokenKind.String -> SpanStyle(colors.syntaxString)
    CfCodeTokenKind.Variable -> SpanStyle(colors.syntaxVariable)
    CfCodeTokenKind.Comment -> SpanStyle(colors.syntaxComment, fontStyle = FontStyle.Italic)
}

/** Splits a Bash command into tokens for its colors. The tokens together are the same text. */
public fun cfTokenizeBash(source: String): List<CfCodeToken> = BashTokenizer(source).read()

private class BashTokenizer(private val source: String) {
    private val tokens = mutableListOf<CfCodeToken>()
    private var index = 0
    private var expectsCommand = true

    fun read(): List<CfCodeToken> {
        while (index < source.length) next()
        return tokens
    }

    private fun next() {
        val character = source[index]
        val previous = source.getOrNull(index - 1)
        val lineEnd = LineContinuation.matchAt(source, index)
        val operator = Operators.find { source.startsWith(it, index) }
        when {
            character.isWhitespace() -> {
                val end = indexFrom(index) { !it.isWhitespace() }
                if ('\n' in source.substring(index, end)) expectsCommand = true
                add(CfCodeTokenKind.Plain, end)
            }
            lineEnd != null -> add(CfCodeTokenKind.Plain, lineEnd.range.last + 1)
            character == '#' && (previous == null || previous.isWhitespace() || previous in ";|&()") ->
                add(CfCodeTokenKind.Comment, indexFrom(index) { it == '\n' })
            character == '"' || character == '\'' -> {
                if (!continuesAssignment()) expectsCommand = false
                add(CfCodeTokenKind.String, quotedEnd(character))
            }
            character == '$' -> {
                if (!continuesAssignment()) expectsCommand = false
                add(CfCodeTokenKind.Variable, variableEnd())
            }
            operator != null -> {
                if (operator in CommandOperators) expectsCommand = true
                add(CfCodeTokenKind.Operator, index + operator.length)
            }
            else -> word()
        }
    }

    private fun word() {
        val end = wordEnd()
        val value = source.substring(index, end)
        val kind = when {
            Assignment.containsMatchIn(value) -> CfCodeTokenKind.Variable
            value.startsWith("-") -> CfCodeTokenKind.Option
            expectsCommand -> CfCodeTokenKind.Command.also { expectsCommand = value in CommandPrefixes }
            Number.matches(value) -> CfCodeTokenKind.Number
            else -> CfCodeTokenKind.Plain
        }
        add(kind, end)
    }

    private fun add(kind: CfCodeTokenKind, end: Int) {
        val value = source.substring(index, end)
        val previous = tokens.lastOrNull()
        if (previous?.kind == kind) tokens[tokens.lastIndex] = CfCodeToken(previous.value + value, kind)
        else tokens += CfCodeToken(value, kind)
        index = end
    }

    private fun continuesAssignment(): Boolean {
        val previous = tokens.lastOrNull()
        return previous?.kind == CfCodeTokenKind.Variable && Assignment.containsMatchIn(previous.value)
    }

    private fun indexFrom(start: Int, stop: (Char) -> Boolean): Int {
        var end = start
        while (end < source.length && !stop(source[end])) end++
        return end
    }

    private fun quotedEnd(quote: Char): Int {
        var end = index + 1
        while (end < source.length) {
            if (source[end] == '\\' && quote == '"') end += 2
            else if (source[end] == quote) return end + 1
            else end++
        }
        return source.length
    }

    private fun variableEnd(): Int {
        val open = source.getOrNull(index + 1)
        if (open != '{' && open != '(') return Variable.matchAt(source, index + 1)?.let { it.range.last + 1 } ?: (index + 1)
        val close = if (open == '{') '}' else ')'
        var depth = 1
        var end = index + 2
        while (end < source.length && depth > 0) {
            if (source[end] == open) depth++
            if (source[end] == close) depth--
            end++
        }
        return end
    }

    private fun wordEnd(): Int {
        var end = index
        while (end < source.length && !source[end].isWhitespace() && source[end] !in "\"'$;|&()<>") {
            if (source[end] != '\\') end++
            else if (LineContinuation.matchesAt(source, end)) break
            else end = minOf(end + 2, source.length)
        }
        return end
    }

    private companion object {
        val Operators = listOf(
            "2>>", "2>&", "&>>", "<<<", "&&", "||", ";;", ">>", ">&", "<<", "<&", "&>", "2>",
            "|", ";", ">", "<", "&", "(", ")",
        )
        val CommandOperators = setOf("&&", "||", "|", ";", ";;", "&", "(")
        val CommandPrefixes = setOf("command", "env", "exec", "sudo", "time", "xargs")
        val LineContinuation = Regex("\\\\\r?\n")
        val Assignment = Regex("^[A-Za-z_][A-Za-z0-9_]*=")
        val Number = Regex("\\d+(\\.\\d+)?")
        val Variable = Regex("[A-Za-z_][A-Za-z0-9_]*|[0-9]+|[?#@*!$-]")
    }
}
