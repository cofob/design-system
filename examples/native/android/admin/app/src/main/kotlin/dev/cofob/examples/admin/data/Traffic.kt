package dev.cofob.examples.admin.data



/** Adds the hours of all services. All services have the same hours. */
fun sumHours(services: List<Service>): List<Hour> = services.firstOrNull()?.hours.orEmpty().mapIndexed { index, hour ->
    Hour(hour.time, services.sumOf { it.hours[index].requests }, services.sumOf { it.hours[index].errors })
}

fun total(hours: List<Hour>): Hour = Hour(hours.firstOrNull()?.time ?: 0, hours.sumOf { it.requests }, hours.sumOf { it.errors })

val Service.requestsPerDay: Int get() = hours.takeLast(24).sumOf { it.requests }
