mod figures;
mod quotas;

use cofob_design_system::{
    Button, Meter, Sparkline, Stack, Table, TableCell, TableColumn, TableHeaderTone, TableRow,
};
use gpui::{App, Context, IntoElement, ParentElement as _, Render, Styled as _, Window, div, rems};

use crate::{
    components::{
        Columns, Page, Panel, Total, TrafficChart, deployment_timeline, incident_list, last, link,
        loaded, requests_per_day, sum_hours,
    },
    format,
    router::{self, Route},
    store::Store,
    types::{Region, Service},
};

pub struct Overview;

impl Overview {
    pub fn new(_: &mut Window, _: &mut App) -> Self {
        Self
    }
}

impl Render for Overview {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let store = Store::get(cx);
        let add = Button::new("add", "Add service").on_click(|_, _, cx| {
            router::open(Route::new("/services").with("dialog", "add"), cx);
        });
        let content = loaded("services", &store.services, |services| {
            let hours = sum_hours(services);
            Stack::new()
                .child(figures::key_figures(
                    services,
                    &hours,
                    store.deployments.items(),
                ))
                .child(Panel::new("Requests by hour").child(TrafficChart::new("traffic", hours)))
                .child(Panel::new("Busiest services in 24 hours").child(busiest(services)))
        });
        let incidents = loaded("incidents", &store.incidents, |incidents| {
            incident_list(incidents.iter().cloned(), store)
        });
        let regions = loaded("services", &store.services, |services| regions(services));
        let deployments = loaded("deployments", &store.deployments, |_| {
            deployment_timeline(None, 10, store)
        });
        let state = Stack::new()
            .child(Panel::new("Incidents").child(incidents))
            .child(Panel::new("Quotas").child(quotas::quotas(store)))
            .child(Panel::new("Requests by region in 24 hours").child(regions));
        let by_service = Route::new("/services").with("sort", "-deployed");
        let deployments = Panel::new("Recent deployments")
            .action(link("by-service", "By service", by_service))
            .child(deployments);
        let columns = Columns::default()
            .child(content)
            .side(state)
            .side(deployments);
        Page::new("Overview").action(add).child(columns)
    }
}

/// The requests of each region.
fn regions(services: &[Service]) -> Stack {
    let sum = |region: Option<Region>| -> u64 {
        let services = services.iter();
        let services =
            services.filter(|service| region.is_none_or(|region| service.region == region));
        services.map(requests_per_day).sum()
    };
    let all = sum(None).max(1) as f64;
    Stack::new().children(Region::ALL.iter().map(|&region| {
        let requests = sum(Some(region)) as f64;
        Meter::new(region.name(), region.name(), requests)
            .max(all)
            .value_label(format::number(requests))
    }))
}

fn busiest(services: &[Service]) -> Table {
    let mut services: Vec<&Service> = services.iter().collect();
    services.sort_by_key(|service| std::cmp::Reverse(requests_per_day(service)));
    let rows = services.into_iter().take(8).map(|service| {
        let Service {
            id,
            region,
            latency,
            hours,
            ..
        } = service;
        let today = last(hours, 24);
        let total: Total = today.iter().collect();
        TableRow::new()
            .cell(link(id.clone(), id.clone(), format!("/services/{id}")))
            .cell(region.name())
            .cell(format::number(total.requests as f64))
            .cell(format::percent(total.error_rate(), 2))
            .cell(format!("{} ms", format::number(*latency)))
            .cell(traffic_line(service))
    });
    Table::new("busiest", "Busiest services")
        .header_tone(TableHeaderTone::Muted)
        .striped(false)
        .min_width(rems(40.))
        .column(TableColumn::new("Service").row_header())
        .column("Region")
        .column(TableColumn::new("Requests").numeric())
        .column(TableColumn::new("Errors").numeric())
        .column(TableColumn::new("Latency").numeric())
        .column(TableColumn::new("Traffic").width(rems(9.)).controls())
        .body(rows)
}

/// The requests of the last day as a small line.
pub fn traffic_line(service: &Service) -> TableCell {
    let id = &service.id;
    let values = last(&service.hours, 24)
        .iter()
        .map(|hour| f64::from(hour.requests));
    let line = Sparkline::new(values, format!("Requests of {id} in the last 24 hours"));
    TableCell::element(div().w(rems(7.)).child(line.id(format!("traffic {id}"))))
}
