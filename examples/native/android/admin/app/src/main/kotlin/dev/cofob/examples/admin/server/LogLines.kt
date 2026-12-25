package dev.cofob.examples.admin.server

import dev.cofob.examples.admin.data.LogLevel
import dev.cofob.examples.admin.data.LogLine
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.ServiceStatus

private const val INTERVAL = 1100L
private const val COUNT = 120
private val paths = listOf("/", "/login", "/api/items", "/api/items/4812", "/api/search?q=lamp", "/export")

private fun createLine(service: Service, id: Long): LogLine {
    val random = SeededRandom((id * 7 + service.id.length * 131).toInt())
    random.next()
    val value = random.next()
    val level = when {
        value < 0.2 -> LogLevel.Debug
        value < 0.88 -> LogLevel.Info
        value < 0.96 -> LogLevel.Warn
        else -> LogLevel.Error
    }
    val path = random.pick(paths)
    val text = when (level) {
        LogLevel.Debug -> random.pick("cache hit key=${random.hex(8)}", "pool: 4 of 20 connections in use")

        LogLevel.Info -> random.pick(
            "GET $path 200 ${random.integer(4, 240)} ms",
            "POST $path 201 ${random.integer(20, 400)} ms",
            "job ${random.hex(6)} finished in ${random.integer(1, 40)} s",
        )

        LogLevel.Warn -> random.pick("GET $path took ${random.integer(1100, 4800)} ms", "retry 1 of 2: upstream closed the connection")

        LogLevel.Error -> random.pick("GET $path 500: connection to db.internal timed out", "job ${random.hex(6)} failed: out of memory")
    }
    return LogLine(id, id * INTERVAL, level, text)
}

/** Returns the lines after [after], or the last 120 lines. A line depends only on its number. */
fun readLog(service: Service, after: Long?, now: Long): List<LogLine> {
    if (service.status != ServiceStatus.Running) return emptyList()
    val last = now / INTERVAL
    val first = maxOf((after ?: 0) + 1, last - COUNT + 1)
    return (first..last).map { createLine(service, it) }
}
