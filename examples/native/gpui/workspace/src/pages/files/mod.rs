mod details;
mod upload;

use cofob_design_system::{
    Button, ButtonVariant, EmptyState, Gap, Grid, Highlight, Icon, Inline, Lightbox, List,
    ListItem, MediaItem, ResponsiveImage, SearchField, SegmentedControl, Select, Size, Stack, Text,
    TextEvent, TextFieldState, TextTone, Theme, color, length,
};
use gpui::{
    AnyElement, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    SharedString, Styled as _, Window, div, rems,
};

use self::{details::FileDetails, upload::UploadDialog};
use super::{text_field, today::author};
use crate::{
    components::{MasterDetail, Page, file_icon, link},
    format, icons,
    router::{self, Route, Router},
    store::Workspace,
    types::{FileKind, StoredFile},
};

pub struct Files {
    query: Entity<TextFieldState>,
    kind: Option<FileKind>,
    list: bool,
    details: Option<Entity<FileDetails>>,
    upload: Entity<UploadDialog>,
}

impl Files {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        cx.observe_in(&Router::global(cx), window, |this, _, window, cx| {
            this.follow(window, cx);
        })
        .detach();
        cx.observe_in(&Workspace::global(cx), window, |this, _, window, cx| {
            this.follow(window, cx);
        })
        .detach();
        let query = text_field("", window, cx);
        cx.subscribe(&query, |_, _, event, cx| {
            if matches!(event, TextEvent::Change) {
                cx.notify();
            }
        })
        .detach();
        let mut page = Self {
            query,
            kind: None,
            list: false,
            details: None,
            upload: cx.new(UploadDialog::new),
        };
        page.follow(window, cx);
        page
    }

    /// Shows the file of the address.
    fn follow(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let id = router::current(cx).get("file");
        let file = Workspace::get(cx).file(&id).cloned();
        let shown = self.details.as_ref().map(|view| view.read(cx).id.clone());
        if shown != file.as_ref().map(|file| file.id.clone()) {
            self.details = file.map(|file| cx.new(|cx| FileDetails::new(&file, window, cx)));
        }
        cx.notify();
    }

    pub fn focus_search(&self, window: &mut Window, cx: &mut App) {
        self.query.update(cx, |query, cx| query.focus(window, cx));
    }

    fn filters(&self, cx: &mut Context<Self>) -> Inline {
        let search = SearchField::new(&self.query)
            .accessibility_label("Search in files")
            .placeholder("Search in files");
        let kind = Select::new("type")
            .accessibility_label("Type")
            .options(
                [("all", "All types")]
                    .into_iter()
                    .chain(FileKind::options()),
            )
            .value(self.kind.map_or("all", FileKind::id))
            .on_value_change(cx.listener(|this, kind: &SharedString, _, cx| {
                this.kind = FileKind::find(kind);
                cx.notify();
            }));
        let layout = SegmentedControl::new("layout", "Layout")
            .label_hidden(true)
            .options([("grid", "Grid"), ("list", "List")])
            .value(if self.list { "list" } else { "grid" })
            .on_value_change(cx.listener(|this, layout: &SharedString, _, cx| {
                this.list = layout == "list";
                cx.notify();
            }));
        Inline::new()
            .gap(Gap::Sm)
            .child(div().w(rems(16.)).child(search))
            .child(div().w(rems(13.)).child(kind))
            .child(layout)
    }
}

fn name(file: &StoredFile, query: &str) -> Highlight {
    Highlight::new(file.name.clone(), query.to_string()).id(format!("name {}", file.id))
}

fn list(files: &[StoredFile], query: &str, cx: &App) -> List {
    let items = files.iter().map(|file| {
        let route = Route::file(&file.id);
        ListItem::new(file.id.clone(), name(file, query))
            .icon(file_icon(file.kind))
            .description(author(&file.id, &file.author, file.at, cx))
            .trailing(format::bytes(file.size))
            .on_click(move |_, _, cx| router::open(route.clone(), cx))
    });
    List::new("files").label("Files").items(items)
}

/// The files as pictures. All pictures are in one viewer.
fn grid(files: Vec<StoredFile>, window: &Window, cx: &App) -> Lightbox {
    let workspace = Workspace::get(cx);
    let pictures = files.iter().filter_map(|file| {
        let label = format!("Preview of {}", file.name);
        Some(MediaItem::new(file.picture()?, label))
    });
    let pictures: Vec<MediaItem> = pictures.collect();
    let authors: Vec<SharedString> = files
        .iter()
        .map(|file| workspace.person(&file.author).name.clone())
        .collect();
    let width = window.viewport_size().width / window.rem_size() * 16.;
    Lightbox::new("viewer", pictures).content(move |links, window, cx| {
        let mut index = 0;
        let cells = files.iter().zip(&authors).map(|(file, author)| {
            let preview = match file.picture() {
                Some(picture) => {
                    let label = format!("Preview of {}", file.name);
                    let picture = ResponsiveImage::new(picture, label).aspect_ratio(1.5);
                    index += 1;
                    links.link(index - 1, picture, window, cx)
                }
                None => icon(file.kind, window, cx),
            };
            let route = Route::file(&file.id);
            let link = link(format!("open {}", file.id), file.name.clone(), route);
            Stack::new()
                .gap(Gap::Xs)
                .child(preview)
                .child(Text::new(link).id(format!("link {}", file.id)).lines(1))
                .child(
                    Text::new(format!("{author}, {}", format::bytes(file.size)))
                        .id(format!("size {}", file.id))
                        .size(Size::Sm)
                        .tone(TextTone::Muted),
                )
                .into_any_element()
        });
        let cells: Vec<AnyElement> = cells.collect();
        Grid::new("files")
            .list("Files")
            .min_column_width((width * 0.12).clamp(144., 320.))
            .gap(Gap::Lg)
            .children(cells)
    })
}

/// The place of the picture for a file without one.
fn icon(kind: FileKind, window: &Window, cx: &App) -> AnyElement {
    let theme = Theme::current(window, cx);
    div()
        .flex()
        .items_center()
        .justify_center()
        .w_full()
        .aspect_ratio(1.5)
        .border_1()
        .border_color(color(theme.palette.border))
        .rounded(length(theme.metrics.radius_lg))
        .bg(color(theme.palette.surface))
        .text_color(color(theme.palette.text_muted))
        .child(file_icon(kind).size(24.))
        .into_any_element()
}

impl Render for Files {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let query = self.query.read(cx).value(cx);
        let query: SharedString = query.trim().to_string().into();
        let files = Workspace::get(cx).data.files.iter();
        let files: Vec<StoredFile> = files
            .filter(|file| self.kind.is_none_or(|kind| file.kind == kind))
            .filter(|file| file.name.to_lowercase().contains(&query.to_lowercase()))
            .cloned()
            .collect();
        let upload = Button::new("upload", "Upload")
            .start_icon(Icon::new(icons::UPLOAD))
            .on_click(|_, _, cx| router::open("/files?upload=1", cx));
        let content = if files.is_empty() {
            let all = Button::new("all", "Show all files")
                .variant(ButtonVariant::Secondary)
                .on_click(cx.listener(|this, _, window, cx| {
                    this.kind = None;
                    this.query
                        .update(cx, |query, cx| query.set_value("", window, cx));
                    cx.notify();
                }));
            EmptyState::new("No files found")
                .action(all)
                .into_any_element()
        } else if self.list {
            list(&files, &query, cx).into_any_element()
        } else {
            grid(files, window, cx).into_any_element()
        };
        let page = Page::new("Files")
            .action(upload)
            .child(self.filters(cx))
            .child(content);
        div()
            .size_full()
            .child(
                MasterDetail::new(page, "Select a file")
                    .details(self.details.clone())
                    .rows(self.list),
            )
            .child(self.upload.clone())
    }
}
