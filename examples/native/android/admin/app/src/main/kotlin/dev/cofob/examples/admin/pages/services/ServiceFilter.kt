package dev.cofob.examples.admin.pages.services

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.cofob.design.CfOption
import dev.cofob.design.CfSegmentedControl
import dev.cofob.design.CfSelect
import dev.cofob.examples.admin.components.FilterSelect
import dev.cofob.examples.admin.data.Region
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.ServiceStatus
import dev.cofob.examples.admin.data.ServiceType
import dev.cofob.examples.admin.data.requestsPerDay
import kotlinx.serialization.Serializable

enum class ServiceSort(val value: (Service) -> Comparable<*>) {
    Name({ it.id }),
    Status({ it.status }),
    Type({ it.type }),
    Region({ it.region }),
    Requests({ it.requestsPerDay }),
    Latency({ it.latency }),
    Deployed({ it.deployedAt }),
}

/** Null shows all. */
@Serializable
data class ServiceFilter(
    val status: ServiceStatus? = null,
    val type: ServiceType? = null,
    val region: Region? = null,
    val sort: ServiceSort = ServiceSort.Name,
    val ascending: Boolean = true,
) {
    val active: Boolean get() = status != null || type != null || region != null

    fun apply(services: List<Service>, query: String): List<Service> {
        val order = Comparator<Service> { a, b -> compareValues(sort.value(a) as Comparable<Any>, sort.value(b)) }
        return services
            .filter { status == null || it.status == status }
            .filter { type == null || it.type == type }
            .filter { region == null || it.region == region }
            .filter { "${it.id} ${it.description}".contains(query.trim(), ignoreCase = true) }
            .sortedWith((if (ascending) order else order.reversed()).thenBy { it.id })
    }
}

/** Fields for the filters. In the table, the header changes the order, so [order] is only for the list. */
@Composable
fun ServiceFilterFields(filter: ServiceFilter, onChange: (ServiceFilter) -> Unit, modifier: Modifier = Modifier, order: Boolean = false) {
    FilterSelect("Status", "All statuses", ServiceStatus.entries, filter.status, modifier) { onChange(filter.copy(status = it)) }
    FilterSelect("Type", "All types", ServiceType.entries, filter.type, modifier) { onChange(filter.copy(type = it)) }
    FilterSelect("Region", "All regions", Region.entries, filter.region, modifier) { onChange(filter.copy(region = it)) }
    if (order) {
        CfSelect(ServiceSort.entries.map { CfOption(it, it.name) }, filter.sort, { onChange(filter.copy(sort = it)) }, modifier, "Order")
        val directions = listOf(CfOption(true, "Ascending"), CfOption(false, "Descending"))
        CfSegmentedControl(directions, filter.ascending, { onChange(filter.copy(ascending = it)) }, "Direction", modifier, labelHidden = true, fullWidth = true)
    }
}
