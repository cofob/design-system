use std::{fmt::Write as _, fs, rc::Rc, time::Duration};

use cofob_design_system::{
    Alert, Align, Button, ButtonVariant, EmptyState, Gap, Icon, Inline, Justify, Log, LogLine,
    SearchField, Stack, TextEvent, TextFieldState, Toast, ToggleGroup, Tone,
};
use gpui::{
    App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, SharedString,
    Styled as _, Task, Window, rems,
};

use crate::{
    components::{load_error, skeleton, small_text},
    icons,
    store::Store,
    types::{Id, LogEntry, LogLevel, ServiceStatus},
};

const INTERVAL: Duration = Duration::from_millis(1200);
const MAX_LINES: usize = 600;

pub struct Logs {
    service: Id,
    /// Empty until the first request ends.
    lines: Option<Vec<LogEntry>>,
    /// The lines that match the filters.
    shown: Rc<[LogLine]>,
    error: Option<SharedString>,
    search: Entity<TextFieldState>,
    levels: Vec<SharedString>,
    /// Loads new lines. While the log is paused, there is no task.
    polling: Option<Task<()>>,
}

impl Logs {
    pub fn new(service: Id, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let search = cx.new(|cx| TextFieldState::new(window, cx));
        cx.subscribe(&search, |this, _, event, cx| {
            if matches!(event, TextEvent::Change) {
                this.filter(cx);
            }
        })
        .detach();
        let levels = [LogLevel::Info, LogLevel::Warn, LogLevel::Error];
        Self {
            service,
            lines: None,
            shown: Rc::default(),
            error: None,
            search,
            levels: levels.map(|level| level.name().into()).into(),
            polling: Some(Self::poll(cx)),
        }
    }

    pub fn focus_search(&self, window: &mut Window, cx: &mut App) {
        self.search
            .update(cx, |search, cx| search.focus(window, cx));
    }

    fn poll(cx: &mut Context<Self>) -> Task<()> {
        cx.spawn(async move |this, cx| {
            loop {
                let request = this.update(cx, |this, cx| {
                    let lines = this.lines.as_ref();
                    let last = lines.and_then(|lines| lines.last()).map(|line| line.id);
                    let service = this.service.clone();
                    Store::change(cx, |store, cx| {
                        store.request(cx, move |server, _| server.log(&service, last))
                    })
                });
                let Ok(request) = request else {
                    return;
                };
                let result = request.await;
                let applied = this.update(cx, |this, cx| {
                    match result {
                        Ok(added) => {
                            this.error = None;
                            let lines = this.lines.get_or_insert_default();
                            lines.extend(added);
                            lines.drain(..lines.len().saturating_sub(MAX_LINES));
                        }
                        Err(error) => this.error = Some(error.message),
                    }
                    this.filter(cx);
                });
                if applied.is_err() {
                    return;
                }
                cx.background_executor().timer(INTERVAL).await;
            }
        })
    }

    fn query(&self, cx: &App) -> String {
        self.search.read(cx).value(cx).trim().to_lowercase()
    }

    fn matching(&self, cx: &App) -> Vec<&LogEntry> {
        let query = self.query(cx);
        let lines = self.lines.iter().flatten();
        lines
            .filter(|line| self.levels.iter().any(|level| level == line.level.name()))
            .filter(|line| line.text.to_lowercase().contains(&query))
            .collect()
    }

    fn filter(&mut self, cx: &mut Context<Self>) {
        let lines = self.matching(cx).into_iter().map(|line| {
            LogLine::new(line.id, line.text.clone())
                .time(line.time)
                .level(line.level.name())
        });
        self.shown = lines.collect();
        cx.notify();
    }

    /// Asks for a place and writes the visible lines there.
    fn download(&self, cx: &mut Context<Self>) {
        let mut text = String::new();
        for LogEntry {
            time,
            level,
            text: message,
            ..
        } in self.matching(cx)
        {
            writeln!(text, "{time:.3} {:<5} {message}", level.name()).ok();
        }
        let folder = std::env::home_dir().unwrap_or_default();
        let path = cx.prompt_for_new_path(&folder, Some(&format!("{}.log", self.service)));
        cx.spawn(async move |_, cx| {
            let Ok(Ok(Some(path))) = path.await else {
                return;
            };
            let written = cx
                .background_spawn(async move { fs::write(path, text) })
                .await;
            if let Err(error) = written {
                let toast = Toast::new("The log was not saved").description(error.to_string());
                cx.update(|cx| Store::toast(toast.tone(Tone::Danger), cx));
            }
        })
        .detach();
    }

    fn toolbar(&self, cx: &Context<Self>) -> Inline {
        let paused = self.polling.is_none();
        let levels = LogLevel::ALL
            .iter()
            .map(|level| (level.name(), level.name()));
        let filters = Inline::new()
            .align(Align::End)
            .gap(Gap::Sm)
            .child(
                gpui::div()
                    .w(rems(16.))
                    .child(SearchField::new(&self.search).label("Search")),
            )
            .child(
                ToggleGroup::new("levels", "Levels")
                    .multiple(true)
                    .items(levels)
                    .value(self.levels.clone())
                    .on_value_change(cx.listener(|this, levels: &[SharedString], _, cx| {
                        this.levels = levels.to_vec();
                        this.filter(cx);
                    })),
            );
        let (icon, label) = if paused {
            (icons::PLAY, "Continue")
        } else {
            (icons::PAUSE, "Pause")
        };
        let pause = Button::new("pause", label)
            .variant(ButtonVariant::Secondary)
            .start_icon(Icon::new(icon))
            .on_click(cx.listener(|this, _, _, cx| {
                this.polling = match this.polling.take() {
                    Some(_) => None,
                    None => Some(Self::poll(cx)),
                };
                cx.notify();
            }));
        let download = Button::new("download", "Download")
            .variant(ButtonVariant::Secondary)
            .start_icon(Icon::new(icons::DOWNLOAD))
            .disabled(self.shown.is_empty())
            .on_click(cx.listener(|this, _, _, cx| this.download(cx)));
        Inline::new()
            .align(Align::End)
            .justify(Justify::Between)
            .child(filters)
            .child(Inline::new().gap(Gap::Sm).child(pause).child(download))
    }
}

impl Render for Logs {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let store = Store::get(cx);
        let Some(lines) = &self.lines else {
            let error = self.error.as_ref().map(|error| {
                // The next request starts without the person too.
                let this = cx.weak_entity();
                load_error("The log did not load", error, false, move |_, cx| {
                    this.update(cx, |this, cx| this.polling = Some(Self::poll(cx)))
                        .ok();
                })
            });
            let placeholder = error.is_none().then(skeleton);
            return Stack::new()
                .children(error)
                .children(placeholder)
                .into_any_element();
        };
        let service = store.service(&self.service);
        if let Some(service) = service
            && lines.is_empty()
            && service.status != ServiceStatus::Running
        {
            let text = format!("{} is {}.", service.id, service.status.name());
            return EmptyState::new("No lines")
                .description(text)
                .into_any_element();
        }
        let error = self.error.as_ref().map(|error| {
            Alert::new("error")
                .tone(Tone::Danger)
                .title("No new lines")
                .text(format!("{error} The next request starts in a moment."))
        });
        // The log fills the window below the bar, the title, and the filters.
        let height = (window.viewport_size().height / window.rem_size() - 24.).max(16.);
        let log = Log::new("log", format!("Log of {}", self.service))
            .lines(self.shown.clone())
            .query(self.query(cx))
            .time_zone(store.format().time_zone)
            .max_height(rems(height));
        let paused = if self.polling.is_none() {
            ", paused"
        } else {
            ""
        };
        let count = format!("{} of {} lines{paused}", self.shown.len(), lines.len());
        Stack::new()
            .child(self.toolbar(cx))
            .children(error)
            .child(log)
            .child(small_text(count))
            .into_any_element()
    }
}
