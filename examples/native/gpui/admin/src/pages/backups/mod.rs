mod import;
mod restore;
mod storage;

use std::collections::BTreeSet;

use cofob_design_system::{
    Align, Button, ButtonVariant, Choice, Combobox, ComboboxEvent, ComboboxState, EmptyState, Gap,
    Grid, Icon, IconButton, IconButtonSize, Inline, Pagination, Progress, Select, Size, Stack,
    Table, TableBody, TableCell, TableColumn, TableEmpty, TableHeaderTone, TableRow, TableSkeleton,
    TextPart,
};
use gpui::{
    AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, SharedString,
    Window, rems,
};

use self::{import::ImportDrawer, restore::RestoreDialog};
use crate::{
    components::{Columns, Page, link, load_error, small_text},
    format, icons,
    router::{self, Router, set_query},
    store::Store,
    types::{Backup, BackupKind, Service},
};

const PAGE_SIZE: usize = 12;

pub struct Backups {
    service: Entity<ComboboxState>,
    /// The options of the service filter.
    names: BTreeSet<SharedString>,
    import: Entity<ImportDrawer>,
    restore: Entity<RestoreDialog>,
}

/// The services as options, in the order of their names.
fn service_options(services: &[Service], description: fn(&Service) -> SharedString) -> Vec<Choice> {
    let mut services: Vec<&Service> = services.iter().collect();
    services.sort_by(|a, b| a.id.cmp(&b.id));
    let options = services.into_iter().map(|service| {
        let choice = Choice::new(service.id.clone(), service.id.clone());
        match description(service) {
            text if text.is_empty() => choice,
            text => choice.description(text),
        }
    });
    options.collect()
}

impl Backups {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let service = cx.new(|cx| ComboboxState::new(window, cx));
        cx.subscribe(&service, |_, field, event, cx| {
            if matches!(event, ComboboxEvent::Value) {
                let value = field.read(cx).value().first().cloned().unwrap_or_default();
                set_query(&[("service", &value), ("page", "")], cx);
            }
        })
        .detach();
        let (router, store) = (Router::global(cx), Store::global(cx));
        cx.observe_in(&router, window, |this, _, window, cx| {
            this.follow(window, cx)
        })
        .detach();
        cx.observe_in(&store, window, |this, _, window, cx| {
            this.follow(window, cx)
        })
        .detach();
        let mut page = Self {
            service,
            names: BTreeSet::new(),
            import: cx.new(|cx| ImportDrawer::new(window, cx)),
            restore: cx.new(|cx| RestoreDialog::new(window, cx)),
        };
        page.follow(window, cx);
        page
    }

    /// Gives the services and the filter of the address to the field.
    fn follow(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let store = Store::get(cx);
        // Backups can belong to services that are deleted.
        let backups = store
            .backups
            .items()
            .iter()
            .map(|backup| backup.service_id.clone());
        let services = store
            .services
            .items()
            .iter()
            .map(|service| service.id.clone());
        let names: BTreeSet<SharedString> = backups.chain(services).collect();
        let wanted = router::current(cx).get("service");
        let changed = names != self.names;
        self.names = names;
        self.service.update(cx, |field, cx| {
            if changed {
                let options = self
                    .names
                    .iter()
                    .map(|name| Choice::new(name.clone(), name.clone()));
                field.set_options(options.collect(), window, cx);
            }
            if changed || field.value().first().cloned().unwrap_or_default() != wanted {
                field.set_value(Some(wanted).filter(|name| !name.is_empty()), window, cx);
            }
        });
        cx.notify();
    }

    fn row(&self, backup: &Backup, store: &Store, cx: &Context<Self>) -> TableRow {
        let Backup {
            id,
            service_id,
            created_at,
            ..
        } = backup;
        let format = store.format();
        let name = format!("{service_id}, {}", format.date_time(*created_at));
        let exists = store.services.data.is_none() || store.service(service_id).is_some();
        let service = if exists {
            let open = link(
                format!("open {id}"),
                service_id.clone(),
                format!("/services/{service_id}"),
            );
            TextPart::from(open)
        } else {
            let deleted = Stack::new()
                .gap(Gap::None)
                .child(gpui::Text::new(
                    format!("name {id}").into(),
                    service_id.clone(),
                ))
                .child(small_text("deleted").id(format!("deleted {id}")));
            TextPart::element(service_id.clone(), deleted)
        };
        let actions = match &backup.restore {
            Some(restore) => {
                let label = format!("Restoring {}", restore.target_id);
                let progress = Progress::new(format!("restore {id}"), label);
                let progress = progress.value(f64::from(restore.progress)).show_value(true);
                TableCell::element(progress)
            }
            None => {
                let (restored, deleted) = (backup.clone(), backup.clone());
                let restore = Button::new(format!("restore {id}"), "Restore")
                    .size(Size::Sm)
                    .variant(ButtonVariant::Secondary)
                    .accessibility_label(format!("Restore {name}"))
                    .on_click(cx.listener(move |this, _, window, cx| {
                        this.restore.update(cx, |dialog, cx| {
                            dialog.show(restored.clone(), window, cx);
                        });
                    }));
                let delete = IconButton::new(format!("delete {id}"), format!("Delete {name}"))
                    .icon(Icon::new(icons::TRASH_2))
                    .size(IconButtonSize::Sm)
                    .variant(ButtonVariant::Ghost)
                    .on_click(move |_, _, cx| Store::delete_backup(&deleted, cx));
                TableCell::element(
                    Inline::new()
                        .gap(Gap::Sm)
                        .wrap(false)
                        .child(restore)
                        .child(delete),
                )
            }
        };
        TableRow::new()
            .cell(service)
            .cell(format.ago(format!("created {id}"), *created_at))
            .cell(backup.kind.name())
            .cell(format::bytes(backup.size))
            .cell(actions)
    }

    fn filters(&self, kind: SharedString) -> Grid {
        let kinds = BackupKind::ALL
            .iter()
            .map(|kind| Choice::new(kind.name(), kind.name()));
        Grid::new("filters")
            .columns(4)
            .min_column_width(160.)
            .gap(Gap::Sm)
            .child(
                Combobox::new(&self.service)
                    .label("Service")
                    .placeholder("All services")
                    .clearable(true),
            )
            .child(
                Select::new("kind")
                    .label("Kind")
                    .options([Choice::new("", "All kinds")].into_iter().chain(kinds))
                    .value(kind)
                    .on_value_change(|kind, _, cx| set_query(&[("kind", kind), ("page", "")], cx)),
            )
    }
}

impl Render for Backups {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let store = Store::get(cx);
        let route = router::current(cx);
        let backups = &store.backups;
        let (service, kind) = (route.get("service"), route.get("kind"));
        let mut results: Vec<&Backup> = backups
            .items()
            .iter()
            .filter(|backup| service.is_empty() || backup.service_id == service)
            .filter(|backup| kind.is_empty() || kind == backup.kind.name())
            .collect();
        results.sort_by_key(|backup| std::cmp::Reverse(backup.created_at));
        let pages = results.len().div_ceil(PAGE_SIZE).max(1);
        let page = route.page().clamp(1, pages);

        let loaded = backups.data.is_some();
        let summary = if loaded {
            let size: u64 = results.iter().map(|backup| backup.size).sum();
            let name = if results.len() == 1 {
                "backup"
            } else {
                "backups"
            };
            format!("{} {name}, {}", results.len(), format::bytes(size))
        } else {
            "Loading".into()
        };
        let body = if !loaded {
            TableSkeleton::new()
                .rows(PAGE_SIZE)
                .label("Loading backups")
                .into()
        } else if results.is_empty() {
            let text = "No backups match the filters";
            TableEmpty::new(TextPart::element(text, EmptyState::new(text))).into()
        } else {
            let visible = results.iter().skip((page - 1) * PAGE_SIZE).take(PAGE_SIZE);
            let rows = visible.map(|backup| self.row(backup, store, cx));
            TableBody::from(rows.collect::<Vec<_>>())
        };
        let table = Table::new("backups", "Backups")
            .header_tone(TableHeaderTone::Muted)
            .striped(false)
            .min_width(rems(44.))
            .column(TableColumn::new("Service").row_header())
            .column(TableColumn::new("Created").width(rems(9.)))
            .column(TableColumn::new("Kind").width(rems(8.)))
            .column(TableColumn::new("Size").width(rems(7.)).numeric())
            .column(TableColumn::new("Actions").width(rems(11.)).controls())
            .body(body);
        let table = (loaded || backups.error.is_none())
            .then(|| Stack::new().child(small_text(summary)).child(table));
        let error = backups.error.as_ref().map(|error| {
            load_error(
                "The backups did not load",
                error,
                backups.loading,
                |_, cx| {
                    Store::change(cx, |store, cx| store.load::<Vec<Backup>>(cx));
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
            .child(self.filters(kind))
            .children(error)
            .children(table)
            .children(pagination);
        let columns = if backups.items().is_empty() {
            columns
        } else {
            let [services, kinds] = storage::storage(backups.items());
            columns.side(services).side(kinds)
        };
        let import = Button::new("import", "Import backup")
            .on_click(|_, _, cx| set_query(&[("dialog", "import")], cx));
        Page::new("Backups")
            .action(import)
            .child(columns)
            .child(self.restore.clone())
            .child(self.import.clone())
    }
}
