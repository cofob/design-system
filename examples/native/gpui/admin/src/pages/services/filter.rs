use cofob_design_system::TableSort;

use crate::{components::requests_per_day, router::Route, types::Service};

/// Reads the order from the address: `sort=name` is ascending, `sort=-name` is descending.
pub fn read_sort(route: &Route) -> TableSort {
    let sort = route.get("sort");
    match sort.strip_prefix('-') {
        Some(column) => TableSort::descending(column.to_string()),
        None if sort.is_empty() => TableSort::ascending("name"),
        None => TableSort::ascending(sort),
    }
}

pub fn write_sort(sort: &TableSort) -> String {
    match (sort.descending, sort.column.as_ref()) {
        (true, column) => format!("-{column}"),
        (false, "name") => String::new(),
        (false, column) => column.into(),
    }
}

/// Applies the filters and the order from the address.
pub fn select_services<'a>(services: &'a [Service], route: &Route) -> Vec<&'a Service> {
    let text = route.get("q").trim().to_lowercase();
    let is = |name: &str, value: &str| {
        let wanted = route.get(name);
        wanted.is_empty() || wanted == value
    };
    let mut services: Vec<&Service> = services
        .iter()
        .filter(|service| {
            is("status", service.status.name())
                && is("type", service.kind.name())
                && is("region", service.region.name())
                && format!("{} {}", service.id, service.settings.description)
                    .to_lowercase()
                    .contains(&text)
        })
        .collect();
    let sort = read_sort(route);
    services.sort_by(|a, b| {
        let order = match sort.column.as_ref() {
            "status" => a.status.name().cmp(b.status.name()),
            "type" => a.kind.name().cmp(b.kind.name()),
            "region" => a.region.name().cmp(b.region.name()),
            "requests" => requests_per_day(a).cmp(&requests_per_day(b)),
            "latency" => a.latency.cmp(&b.latency),
            "deployed" => a.deployed_at.cmp(&b.deployed_at),
            _ => a.id.cmp(&b.id),
        };
        let order = if sort.descending {
            order.reverse()
        } else {
            order
        };
        order.then_with(|| a.id.cmp(&b.id))
    });
    services
}
