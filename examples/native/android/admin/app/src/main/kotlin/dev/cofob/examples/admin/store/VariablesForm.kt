package dev.cofob.examples.admin.store

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import dev.cofob.examples.admin.data.Variable
import java.util.UUID

/** One row of the form. */
class VariableField(private val id: String, key: String, value: String, secret: Boolean) {
    val key = TextFieldState(key)
    val value = TextFieldState(value)
    var secret by mutableStateOf(secret)

    constructor(variable: Variable) : this(variable.id, variable.key, variable.value, variable.secret)

    fun toVariable() = Variable(id, key.text.toString(), value.text.toString(), secret)
}

private val variableName = Regex("[A-Z][A-Z0-9_]*")

/** The variables of a service with the changes that are not saved. */
class VariablesForm(val serviceId: String, initial: List<Variable>) {
    private var saved by mutableStateOf(initial)
    var fields by mutableStateOf(initial.map(::VariableField))

    /** Errors show only after the first try to save. */
    var checked by mutableStateOf(false)

    val current: List<Variable> get() = fields.map { it.toVariable() }

    val changes: Int
        get() {
            val before = saved.associateBy { it.id }
            val now = current.associateBy { it.id }
            return before.keys.count { it !in now } + now.values.count { before[it.id] != it }
        }

    fun error(field: VariableField): String? {
        if (!checked) return null
        val key = field.key.text.toString()
        return when {
            !variableName.matches(key) -> "Use capital letters, digits, and underscores."
            fields.count { it.key.text.toString() == key } > 1 -> "$key exists two times."
            else -> null
        }
    }

    fun validate(): Boolean {
        checked = true
        return fields.all { error(it) == null }
    }

    fun markSaved(variables: List<Variable>) {
        saved = variables
        checked = false
    }

    fun discard() {
        fields = saved.map(::VariableField)
        checked = false
    }

    fun createField() = VariableField(UUID.randomUUID().toString(), "", "", secret = false)
}
