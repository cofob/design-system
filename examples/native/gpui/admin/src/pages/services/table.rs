use cofob_design_system::{
    EmptyState, Gap, Highlight, IconButtonSize, Link, Size, Stack, Table, TableBody, TableCell,
    TableCheckbox, TableColumn, TableEmpty, TableHeaderTone, TableRow, TableSkeleton, TableSort,
    TableSortHeader, Text, TextPart, TextTone,
};
use gpui::{ParentElement as _, Styled as _, rems};

use super::{
    PAGE_SIZE,
    filter::{read_sort, write_sort},
};
use crate::{
    components::{link, requests_per_day, service_menu, service_status},
    format,
    pages::overview::traffic_line,
    router::{Route, set_query},
    store::{Store, settings::ServiceColumn},
    types::Service,
};

/// The table without a service has a placeholder while they load, and then `empty`.
pub fn service_table(
    services: Option<&[&Service]>,
    route: &Route,
    preview: Option<&Service>,
    empty: EmptyState,
    store: &Store,
) -> Table {
    let visible = &store.settings.service_columns;
    let table = Table::new("services", "Services")
        .header_tone(TableHeaderTone::Muted)
        .striped(false)
        .min_width(rems(34. + visible.len() as f32 * 7.))
        .sort(Some(read_sort(route)))
        .on_sort_change(|sort: &TableSort, _, cx| {
            set_query(&[("sort", &write_sort(sort)), ("page", "")], cx);
        })
        .column(
            TableColumn::from(TableCheckbox::all("Select all services on this page"))
                .width(rems(3.)),
        )
        .column(TableSortHeader::new("name", "Name").row_header())
        .column(TableSortHeader::new("status", "Status").width(rems(8.)));
    let table = visible
        .iter()
        .fold(table, |table, column| table.column(header(*column)));
    let body = match services {
        None => TableSkeleton::new()
            .rows(PAGE_SIZE)
            .label("Loading services")
            .into(),
        Some([]) => TableEmpty::new(TextPart::element("No services", empty)).into(),
        Some(services) => {
            let rows = services
                .iter()
                .map(|service| row(service, route, preview, store));
            TableBody::from(rows.collect::<Vec<_>>())
        }
    };
    table
        .column(TableColumn::new("Actions").width(rems(5.)).controls())
        .body(body)
}

fn header(column: ServiceColumn) -> TableColumn {
    let sorted = |id: &'static str| TableSortHeader::new(id, column.label());
    match column {
        ServiceColumn::Type => sorted("type").width(rems(6.)),
        ServiceColumn::Region => sorted("region").width(rems(7.)),
        ServiceColumn::Requests => sorted("requests").width(rems(8.)).numeric(),
        ServiceColumn::Traffic => TableColumn::new(column.label()).width(rems(9.)).controls(),
        ServiceColumn::Latency => sorted("latency").width(rems(7.)).numeric(),
        ServiceColumn::Deployed => sorted("deployed").width(rems(9.)),
    }
}

fn cell(column: ServiceColumn, service: &Service, store: &Store) -> TableCell {
    match column {
        ServiceColumn::Type => service.kind.name().into(),
        ServiceColumn::Region => service.region.name().into(),
        ServiceColumn::Requests => format::number(requests_per_day(service) as f64).into(),
        ServiceColumn::Traffic => traffic_line(service),
        ServiceColumn::Latency => format!("{} ms", format::number(service.latency)).into(),
        ServiceColumn::Deployed if service.version == 0 => "never".into(),
        ServiceColumn::Deployed => {
            let id = format!("deployed {}", service.id);
            store.format().ago(id, service.deployed_at).into()
        }
    }
}

fn row(service: &Service, route: &Route, preview: Option<&Service>, store: &Store) -> TableRow {
    let (id, query) = (&service.id, route.get("q"));
    let current = preview.is_some_and(|preview| preview.id == *id);
    let target = match preview {
        Some(_) => route.clone().with("preview", id),
        None => Route::new(format!("/services/{id}")),
    };
    let open: Link = link(id.clone(), id.clone(), target);
    let description = Highlight::new(service.settings.description.clone(), query);
    let name = Stack::new().min_w_0().gap(Gap::None).child(open).child(
        Text::new(description.id(format!("description {id}")))
            .size(Size::Sm)
            .tone(TextTone::Muted),
    );
    let row = TableRow::new()
        .current(current)
        .cell(TableCheckbox::new(id.clone(), format!("Select {id}")))
        .cell(TextPart::element(id.clone(), name))
        .cell(service_status(service, store).id(format!("status {id}")));
    let columns = store.settings.service_columns.iter();
    let row = columns.fold(row, |row, column| row.cell(cell(*column, service, store)));
    row.cell(TableCell::element(service_menu(
        service,
        IconButtonSize::Sm,
    )))
}
