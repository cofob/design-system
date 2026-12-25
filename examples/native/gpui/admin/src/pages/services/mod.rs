mod add;
mod filter;
mod table;

use cofob_design_system::{
    Align, Button, ButtonVariant, Choice, ConfirmOptions, DropdownMenu, EmptyState, Gap, Grid,
    Icon, IconButton, Inline, Justify, MenuItem, Pagination, SearchField, Select, Size, Stack,
    TableSelection, TextFieldState, confirm_dialog,
};
use gpui::{
    AnyElement, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    SharedString, Window,
};

use self::{add::AddServiceDialog, filter::select_services};
use super::search_field;
use crate::{
    components::{
        Columns, Page, Panel, TrafficChart, is_wide, link, load_error, service_deployments,
        service_details, service_status, small_text,
    },
    icons,
    router::{self, Route, set_query},
    store::{Store, count_services, settings::ServiceColumn},
    types::{Id, Region, Service, ServiceStatus, ServiceType},
};

const PAGE_SIZE: usize = 12;

pub struct Services {
    search: Entity<TextFieldState>,
    selected: Vec<Id>,
    add: Entity<AddServiceDialog>,
}

impl Services {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        Self {
            search: search_field(window, cx),
            selected: Vec::new(),
            add: cx.new(|cx| AddServiceDialog::new(window, cx)),
        }
    }

    pub fn focus_search(&self, window: &mut Window, cx: &mut App) {
        self.search
            .update(cx, |search, cx| search.focus(window, cx));
    }

    fn filters(&self, route: &Route) -> Grid {
        let select = |name: &'static str,
                      label: &'static str,
                      all: &'static str,
                      values: Vec<&'static str>| {
            let options = values.into_iter().map(|value| Choice::new(value, value));
            Select::new(name)
                .label(label)
                .options([Choice::new("", all)].into_iter().chain(options))
                .value(route.get(name))
                .on_value_change(move |value, _, cx| set_query(&[(name, value), ("page", "")], cx))
        };
        let statuses = ServiceStatus::ALL.iter().map(|status| status.name());
        let kinds = ServiceType::ALL.iter().map(|kind| kind.name());
        let regions = Region::ALL.iter().map(|region| region.name());
        Grid::new("filters")
            .columns(4)
            .min_column_width(160.)
            .gap(Gap::Sm)
            .child(SearchField::new(&self.search).label("Search"))
            .child(select(
                "status",
                "Status",
                "All statuses",
                statuses.collect(),
            ))
            .child(select("type", "Type", "All types", kinds.collect()))
            .child(select("region", "Region", "All regions", regions.collect()))
    }

    /// Number of results, or the actions for the selected rows.
    fn bulk_actions(selected: &[Id], results: Option<usize>, cx: &mut Context<Self>) -> Inline {
        let columns = column_menu(cx);
        let row = Inline::new().justify(Justify::Between).gap(Gap::Sm);
        if selected.is_empty() {
            let text = results.map_or_else(|| "Loading".into(), count_services);
            return row.child(small_text(text)).child(columns);
        }
        let button = |id: &'static str,
                      label: &'static str,
                      run: fn(&mut Self, &mut Window, &mut Context<Self>)| {
            Button::new(id, label)
                .size(Size::Sm)
                .variant(ButtonVariant::Secondary)
                .on_click(cx.listener(move |this, _, window, cx| run(this, window, cx)))
        };
        let actions = Inline::new()
            .gap(Gap::Sm)
            .child(small_text(format!("{} selected", selected.len())))
            .child(button("start", "Start", |this, _, cx| {
                Store::set_services_running(this.active(cx), true, cx);
            }))
            .child(button("stop", "Stop", |this, window, cx| {
                this.stop(window, cx)
            }))
            .child(button("restart", "Restart", |this, _, cx| {
                Store::restart_services(this.active(cx), cx);
            }))
            .child(
                button("delete", "Delete", |this, _, cx| {
                    Store::delete_services(this.active(cx), cx);
                    this.selected.clear();
                })
                .variant(ButtonVariant::Danger),
            )
            .child(
                button("clear", "Clear", |this, _, cx| {
                    this.selected.clear();
                    cx.notify();
                })
                .variant(ButtonVariant::Ghost),
            );
        row.child(actions).child(columns)
    }

    /// The selected services that the filters show. The actions must not change rows that nobody sees.
    fn active(&self, cx: &App) -> Vec<Id> {
        let results = select_services(Store::get(cx).services.items(), &router::current(cx));
        let visible = results.into_iter().map(|service| &service.id);
        visible
            .filter(|id| self.selected.contains(id))
            .cloned()
            .collect()
    }

    fn stop(&self, window: &mut Window, cx: &mut Context<Self>) {
        let ids = self.active(cx);
        let question = ConfirmOptions::new(format!("Stop {}?", count_services(ids.len())))
            .description(format!(
                "{}: no requests and no jobs until the next start.",
                ids.join(", ")
            ))
            .confirm_label("Stop");
        confirm_dialog(question, window, cx, |confirmed, _, cx| {
            if confirmed {
                Store::set_services_running(ids, false, cx);
            }
        });
    }
}

/// Shows and hides the columns of the table.
fn column_menu(cx: &App) -> DropdownMenu {
    let visible = Store::get(cx).settings.service_columns.clone();
    let trigger = Button::new("trigger", "Columns")
        .size(Size::Sm)
        .variant(ButtonVariant::Secondary);
    let items = ServiceColumn::ALL.map(|column| {
        MenuItem::new(column.label(), column.label())
            .checkbox(visible.contains(&column))
            .keep_open(true)
    });
    DropdownMenu::new("columns", trigger)
        .items(items)
        .on_select(|id, _, cx| {
            Store::change_settings(cx, |settings| {
                let visible = std::mem::take(&mut settings.service_columns);
                let columns = ServiceColumn::ALL.into_iter();
                let changed =
                    |column: &ServiceColumn| visible.contains(column) != (id == column.label());
                settings.service_columns = columns.filter(changed).collect();
            });
        })
}

/// The service of one row, beside the table.
fn preview(service: &Service, store: &Store) -> [AnyElement; 2] {
    let id = &service.id;
    let chart = TrafficChart::new(format!("traffic {id}"), service.hours.clone());
    let panel = Panel::new(id.clone())
        .action(link("open", "Open", format!("/services/{id}")))
        .child(service_status(service, store))
        .child(chart);
    let details = Stack::new()
        .child(panel)
        .child(service_details(service, store));
    [
        details.into_any_element(),
        service_deployments(service, store).into_any_element(),
    ]
}

impl Render for Services {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let route = router::current(cx);
        let active = self.active(cx);
        let count = Store::get(cx).services.data.as_ref();
        let count = count.map(|services| select_services(services, &route).len());
        let bulk_actions = Self::bulk_actions(&active, count, cx);

        let store = Store::get(cx);
        let services = &store.services;
        let results = select_services(services.items(), &route);
        let pages = results.len().div_ceil(PAGE_SIZE).max(1);
        let page = route.page().clamp(1, pages);
        let visible: Vec<&Service> = results
            .into_iter()
            .skip((page - 1) * PAGE_SIZE)
            .take(PAGE_SIZE)
            .collect();

        // In a wide window, a click on a name shows the service beside the table.
        let shown = is_wide(window).then(|| {
            let mut services = visible.iter();
            services
                .find(|service| service.id == route.get("preview"))
                .or(visible.first())
                .copied()
        });
        let shown = shown.flatten();

        let empty = if services.items().is_empty() {
            let add = Button::new("add-first", "Add service");
            let add = add.on_click(|_, _, cx| set_query(&[("dialog", "add")], cx));
            EmptyState::new("No services").action(add)
        } else {
            let clear =
                Button::new("clear-filters", "Clear filters").variant(ButtonVariant::Secondary);
            let clear = clear.on_click(|_, _, cx| {
                set_query(
                    &[("q", ""), ("status", ""), ("type", ""), ("region", "")],
                    cx,
                );
            });
            EmptyState::new("No services match the filters").action(clear)
        };
        let ids: Vec<SharedString> = visible.iter().map(|service| service.id.clone()).collect();
        let table = (services.data.is_some() || services.error.is_none()).then(|| {
            let rows = services.data.is_some().then_some(&visible[..]);
            TableSelection::new("selection", ids.clone())
                .value(active)
                .selected_label("Services selected")
                .on_value_change(cx.listener(|this, ids: &[Id], _, cx| {
                    this.selected = ids.to_vec();
                    cx.notify();
                }))
                .child(
                    Stack::new()
                        .child(bulk_actions)
                        .child(table::service_table(rows, &route, shown, empty, store)),
                )
        });
        let error = services.error.as_ref().map(|error| {
            load_error(
                "The services did not load",
                error,
                services.loading,
                |_, cx| {
                    Store::change(cx, |store, cx| store.load::<Vec<Service>>(cx));
                },
            )
        });
        let pagination = (pages > 1).then(|| {
            let pagination = Pagination::new("pages", page, pages).on_page_change(|page, _, cx| {
                set_query(&[("page", &page.to_string())], cx);
            });
            Stack::new().align(Align::Center).child(pagination)
        });
        let columns = Columns::default()
            .child(self.filters(&route))
            .children(error)
            .children(table)
            .children(pagination);
        let columns = match shown {
            Some(service) => {
                let [details, deployments] = preview(service, store);
                columns.side(details).side(deployments)
            }
            None => columns,
        };
        let reload = IconButton::new("reload", "Load the services again")
            .icon(Icon::new(icons::REFRESH_CW))
            .variant(ButtonVariant::Ghost)
            .loading(services.loading && services.data.is_some())
            .on_click(|_, _, cx| Store::change(cx, |store, cx| store.load::<Vec<Service>>(cx)));
        let add = Button::new("add", "Add service");
        Page::new("Services")
            .action(reload)
            .action(add.on_click(|_, _, cx| set_query(&[("dialog", "add")], cx)))
            .child(columns)
            .child(self.add.clone())
    }
}
