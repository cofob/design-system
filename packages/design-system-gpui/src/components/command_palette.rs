use std::{rc::Rc, time::Duration};

use gpui::{
    AnyElement, App, AppContext as _, Context, CursorStyle, ElementId, Entity, Focusable as _,
    FontWeight, InteractiveElement as _, IntoElement, Keystroke, ParentElement as _, RenderOnce,
    Role, ScrollHandle, SharedString, StatefulInteractiveElement as _, Styled as _, Subscription,
    Task, WeakEntity, Window,
    accesskit::{HasPopup, Live},
    div,
    prelude::FluentBuilder as _,
    relative,
};
use gpui_kit::base::{
    self, A11yDisabledExt as _, TestSupportExt as _,
    input::{
        Backspace, Enter, InputAccessibility, InputEvent, InputState, MoveDown, MoveEnd, MoveHome,
        MoveUp,
    },
};

use crate::{
    Icon,
    components::{
        copy::announcement,
        modal::{
            GlyphButton, Modal, ModalPlace, any_modal, glyph_button, keyed_focus, modal,
            with_trigger,
        },
        open_state::{Handler, OpenProps, OpenState, open_props},
        scroll_area::scrollbar,
        text_field::editor_style,
        trigger::{Opens, Trigger},
    },
    icons, shortcut,
    theme::{Theme, color, length},
    tokens::{FONT_WEIGHT_MEDIUM, FONT_WEIGHT_SEMIBOLD},
};

/// The pause in the text after which the search starts.
const SEARCH_DELAY: Duration = Duration::from_millis(200);

type SelectHandler = Rc<dyn Fn(&SharedString, &mut Window, &mut App)>;
type Search = Rc<dyn Fn(SharedString, &mut App) -> Task<Option<Vec<CommandGroup>>>>;

/// A command of a [`CommandPalette`].
#[derive(Clone)]
pub struct CommandItem {
    id: SharedString,
    label: SharedString,
    description: Option<SharedString>,
    keywords: Vec<SharedString>,
    shortcut: Option<SharedString>,
    href: Option<SharedString>,
    disabled: bool,
    on_select: Option<Handler>,
    groups: Vec<CommandGroup>,
}

impl CommandItem {
    pub fn new(id: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            description: None,
            keywords: Vec::new(),
            shortcut: None,
            href: None,
            disabled: false,
            on_select: None,
            groups: Vec::new(),
        }
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// Other words that find the command.
    pub fn keywords<T: Into<SharedString>>(
        mut self,
        keywords: impl IntoIterator<Item = T>,
    ) -> Self {
        self.keywords = keywords.into_iter().map(Into::into).collect();
        self
    }

    /// The keys that do the same. The palette only shows them.
    pub fn shortcut(mut self, shortcut: impl Into<SharedString>) -> Self {
        self.shortcut = Some(shortcut.into());
        self
    }

    /// Opens this address.
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.href = Some(href.into());
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// Runs after the palette closed.
    pub fn on_select(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_select = Some(Rc::new(handler));
        self
    }

    /// The commands of a page that this command opens.
    pub fn groups(mut self, groups: impl IntoIterator<Item = CommandGroup>) -> Self {
        self.groups = groups.into_iter().collect();
        self
    }

    /// Every word of the query must be in the texts of the command.
    fn matches(&self, query: &str) -> bool {
        let mut text = self.label.to_lowercase();
        for part in self.description.iter().chain(&self.keywords) {
            text.push(' ');
            text += &part.to_lowercase();
        }
        let query = query.to_lowercase();
        query.split_whitespace().all(|word| text.contains(word))
    }
}

/// Commands below one title.
#[derive(Clone)]
pub struct CommandGroup {
    label: SharedString,
    commands: Vec<CommandItem>,
}

impl CommandGroup {
    pub fn new(
        label: impl Into<SharedString>,
        commands: impl IntoIterator<Item = CommandItem>,
    ) -> Self {
        Self {
            label: label.into(),
            commands: commands.into_iter().collect(),
        }
    }

    fn matching(&self, query: &str) -> Option<Self> {
        let commands: Vec<CommandItem> = self
            .commands
            .iter()
            .filter(|command| command.matches(query))
            .cloned()
            .collect();
        (!commands.is_empty()).then(|| Self {
            label: self.label.clone(),
            commands,
        })
    }
}

/// Searches commands, pages, or other things and runs the selected one.
#[derive(IntoElement)]
pub struct CommandPalette {
    id: ElementId,
    groups: Vec<CommandGroup>,
    search: Option<Search>,
    trigger: Option<Trigger>,
    opening: OpenProps,
    shortcut: Option<SharedString>,
    label: SharedString,
    placeholder: SharedString,
    empty_label: SharedString,
    loading_label: SharedString,
    error_label: SharedString,
    back_label: SharedString,
    close_label: SharedString,
    on_select: Option<SelectHandler>,
}

open_props!(CommandPalette);

impl CommandPalette {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            groups: Vec::new(),
            search: None,
            trigger: None,
            opening: OpenProps::default(),
            shortcut: None,
            label: "Command palette".into(),
            placeholder: "Search commands".into(),
            empty_label: "No commands found".into(),
            loading_label: "Loading results".into(),
            error_label: "Could not load results".into(),
            back_label: "Back".into(),
            close_label: "Close command palette".into(),
            on_select: None,
        }
    }

    pub fn group(mut self, group: CommandGroup) -> Self {
        self.groups.push(group);
        self
    }

    /// Loads more groups for the text. They follow the matching groups and are not filtered again.
    pub fn search<E: 'static>(
        mut self,
        search: impl Fn(SharedString, &mut App) -> Task<Result<Vec<CommandGroup>, E>> + 'static,
    ) -> Self {
        self.search = Some(Rc::new(move |text, cx| {
            let groups = search(text, cx);
            cx.spawn(async move |_| groups.await.ok())
        }));
        self
    }

    /// The button that opens the palette.
    pub fn trigger(mut self, trigger: impl Into<Trigger>) -> Self {
        self.trigger = Some(trigger.into());
        self
    }

    /// The keys that open and close it in the whole window, such as `mod+k`. They need a modifier key.
    pub fn shortcut(mut self, shortcut: impl Into<SharedString>) -> Self {
        self.shortcut = Some(shortcut.into());
        self
    }

    /// The name of the palette for screen readers.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    pub fn placeholder(mut self, placeholder: impl Into<SharedString>) -> Self {
        self.placeholder = placeholder.into();
        self
    }

    pub fn empty_label(mut self, label: impl Into<SharedString>) -> Self {
        self.empty_label = label.into();
        self
    }

    pub fn loading_label(mut self, label: impl Into<SharedString>) -> Self {
        self.loading_label = label.into();
        self
    }

    pub fn error_label(mut self, label: impl Into<SharedString>) -> Self {
        self.error_label = label.into();
        self
    }

    pub fn back_label(mut self, label: impl Into<SharedString>) -> Self {
        self.back_label = label.into();
        self
    }

    pub fn close_label(mut self, label: impl Into<SharedString>) -> Self {
        self.close_label = label.into();
        self
    }

    /// Gets the identifier of the selected command, after the handler of the command.
    pub fn on_select(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_select = Some(Rc::new(handler));
        self
    }
}

#[derive(Clone, Copy, Default, PartialEq, Eq)]
enum Loading {
    #[default]
    Idle,
    Pending,
    Failed,
}

/// The text, the page, and the results.
struct Palette {
    input: Entity<InputState>,
    groups: Vec<CommandGroup>,
    search: Option<Search>,
    /// The identifiers of the commands that opened the pages, and their places.
    path: Vec<(SharedString, usize)>,
    active: Option<usize>,
    found: Vec<CommandGroup>,
    loading: Loading,
    running: Option<Task<()>>,
    announcement: SharedString,
    scroll: ScrollHandle,
    /// The keys that this window listens to.
    shortcut: Option<(SharedString, Option<Subscription>)>,
    _events: Subscription,
}

impl Palette {
    fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let input = cx.new(|cx| InputState::new(window, cx));
        let events = cx.subscribe(&input, |this, _, event, cx| {
            if matches!(event, InputEvent::Change) {
                this.active = None;
                this.announcement = SharedString::default();
                this.scroll.scroll_to_item(0);
                this.start_search(cx);
                cx.notify();
            }
        });
        Self {
            input,
            groups: Vec::new(),
            search: None,
            path: Vec::new(),
            active: None,
            found: Vec::new(),
            loading: Loading::Idle,
            running: None,
            announcement: SharedString::default(),
            scroll: ScrollHandle::new(),
            shortcut: None,
            _events: events,
        }
    }

    fn text(&self, cx: &App) -> SharedString {
        self.input.read(cx).value()
    }

    fn start_search(&mut self, cx: &mut Context<Self>) {
        let text = self.text(cx);
        self.running = None;
        let Some(search) = self.search.clone().filter(|_| self.path.is_empty()) else {
            return;
        };
        if text.trim().is_empty() {
            self.found.clear();
            self.loading = Loading::Idle;
            return;
        }
        self.loading = Loading::Pending;
        self.running = Some(cx.spawn(async move |this, cx| {
            cx.background_executor().timer(SEARCH_DELAY).await;
            let groups = cx.update(|cx| search(text, cx)).await;
            this.update(cx, |this, cx| {
                this.loading = if groups.is_some() {
                    Loading::Idle
                } else {
                    Loading::Failed
                };
                this.found = groups.unwrap_or_default();
                cx.notify();
            })
            .ok();
        }));
    }

    /// The groups of the open page, and the label of the command that opened it.
    fn page(&self) -> (&[CommandGroup], Option<&SharedString>) {
        let mut groups = self.groups.as_slice();
        let mut label = None;
        for (id, _) in &self.path {
            let mut commands = groups.iter().flat_map(|group| &group.commands);
            if let Some(command) = commands.find(|command| command.id == *id) {
                groups = &command.groups;
                label = Some(&command.label);
            }
        }
        (groups, label)
    }

    fn shown(&self, cx: &App) -> Vec<CommandGroup> {
        let text = self.text(cx);
        let mut shown: Vec<CommandGroup> = self
            .page()
            .0
            .iter()
            .filter_map(|group| group.matching(&text))
            .collect();
        if self.path.is_empty() {
            shown.extend(self.found.iter().filter_map(|group| group.matching("")));
        }
        shown
    }

    /// Goes to another command. Disabled commands are not in the order.
    fn go(&mut self, to: impl Fn(Option<usize>, usize) -> usize, cx: &mut Context<Self>) {
        let shown = self.shown(cx);
        let commands: Vec<&CommandItem> = shown.iter().flat_map(|group| &group.commands).collect();
        let enabled: Vec<usize> = (0..commands.len())
            .filter(|index| !commands[*index].disabled)
            .collect();
        if enabled.is_empty() {
            return;
        }
        let current = active(&shown, self.active);
        let current = enabled.iter().position(|index| Some(*index) == current);
        let next = enabled[to(current, enabled.len())];
        self.active = Some(next);
        self.announcement = commands[next].label.clone();
        self.reveal(&shown, next);
        cx.notify();
    }

    /// The titles of the groups are rows too.
    fn reveal(&self, shown: &[CommandGroup], index: usize) {
        let mut end = 0;
        let titles = shown.iter().take_while(|group| {
            let before = end <= index;
            end += group.commands.len();
            before
        });
        // The title of the first group is a part of the list.
        let row = if index == 0 {
            0
        } else {
            index + titles.count()
        };
        self.scroll.scroll_to_item(row);
    }

    fn clear(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        self.input
            .update(cx, |input, cx| input.set_value("", window, cx));
        self.active = None;
        self.announcement = SharedString::default();
        self.running = None;
        self.found.clear();
        self.loading = Loading::Idle;
        self.scroll.scroll_to_item(0);
        cx.notify();
    }

    fn open_page(
        &mut self,
        id: SharedString,
        index: usize,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        self.path.push((id, index));
        self.clear(window, cx);
    }

    fn back(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        if let Some((_, index)) = self.path.pop() {
            self.clear(window, cx);
            self.active = Some(index);
            self.reveal(&self.shown(cx), index);
            self.input.focus_handle(cx).focus(window, cx);
        }
    }
}

/// The highlighted command. Without one it is the first that is not disabled.
fn active(shown: &[CommandGroup], active: Option<usize>) -> Option<usize> {
    let mut commands = shown.iter().flat_map(|group| &group.commands);
    let count = commands.clone().count();
    active
        .filter(|active| *active < count)
        .or_else(|| commands.position(|command| !command.disabled))
}

/// What a click on a command and Enter do.
#[derive(Clone)]
struct Choose {
    palette: Entity<Palette>,
    state: Entity<OpenState>,
    on_select: Option<SelectHandler>,
}

impl Choose {
    fn run(&self, command: &CommandItem, index: usize, window: &mut Window, cx: &mut App) {
        if command.disabled {
            return;
        }
        if !command.groups.is_empty() {
            self.palette.update(cx, |palette, cx| {
                palette.open_page(command.id.clone(), index, window, cx);
            });
            return;
        }
        // The focus returns first, so that the command can open a dialog.
        OpenState::set(&self.state, false, window, cx);
        if let Some(on_select) = &command.on_select {
            on_select(window, cx);
        }
        if let Some(on_select) = &self.on_select {
            on_select(&command.id, window, cx);
        }
        if let Some(href) = &command.href {
            cx.open_url(href);
        }
    }
}

/// Listens to the keys in the whole window.
fn listen(
    palette: &Entity<Palette>,
    state: &Entity<OpenState>,
    keys: Option<&SharedString>,
    window: &Window,
    cx: &mut App,
) {
    let current = palette.read(cx).shortcut.as_ref().map(|(keys, _)| keys);
    if current == keys {
        return;
    }
    let subscription = keys
        .and_then(|keys| shortcut::binding(keys))
        .and_then(|keys| Keystroke::parse_with_os(&keys, cx.platform_info().os).ok())
        .map(|keys| {
            let state: WeakEntity<OpenState> = state.downgrade();
            let handle = window.window_handle();
            cx.intercept_keystrokes(move |event, window, cx| {
                let pressed = &event.keystroke;
                let fits = pressed.key == keys.key && pressed.modifiers == keys.modifiers;
                let Some(state) = state
                    .upgrade()
                    .filter(|_| fits && window.window_handle() == handle)
                else {
                    return;
                };
                let open = state.read(cx).is_open();
                // It does not open above another dialog.
                if open || !any_modal(window, cx) {
                    cx.stop_propagation();
                    OpenState::set(&state, !open, window, cx);
                }
            })
        });
    palette.update(cx, |palette, _| {
        palette.shortcut = keys.map(|keys| (keys.clone(), subscription));
    });
}

impl RenderOnce for CommandPalette {
    fn render(mut self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let palette = window.use_keyed_state((self.id.clone(), "palette"), cx, |window, cx| {
            Palette::new(window, cx)
        });
        let state = OpenState::keyed(&self.id, std::mem::take(&mut self.opening), window, cx);
        listen(&palette, &state, self.shortcut.as_ref(), window, cx);
        palette.update(cx, |palette, _| {
            palette.groups = std::mem::take(&mut self.groups);
            palette.search = self.search.take();
        });
        let input = palette.read(cx).input.focus_handle(cx);
        let (open, changed) = OpenState::sync(&state, &input, window, cx);
        if changed {
            palette.update(cx, |palette, cx| {
                palette.path.clear();
                palette.clear(window, cx);
            });
        }
        let trigger = self.trigger.take().map(|trigger| {
            trigger.render(
                &self.id,
                Opens {
                    popup: Some(HasPopup::Dialog),
                    open,
                    shortcut: self.shortcut.clone(),
                    on_press: Rc::new(OpenState::toggle(&state)),
                },
            )
        });
        let id = self.id.clone();
        let layer = open.then(|| {
            let layer = Modal {
                id: self.id.clone(),
                label: self.label.clone(),
                description: None,
                state: state.clone(),
                place: ModalPlace::Top,
                size: (576., 480.),
                alert: false,
            };
            let content = self.content(&palette, &state, window, cx);
            modal(layer, content, window, cx)
        });
        with_trigger(id, trigger, layer)
    }
}

impl CommandPalette {
    fn content(
        self,
        palette: &Entity<Palette>,
        state: &Entity<OpenState>,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let theme = Theme::current(window, cx);
        let (colors, metrics) = (theme.palette, theme.metrics);
        let this = palette.read(cx);
        let shown = this.shown(cx);
        let active = active(&shown, this.active);
        let title = this.page().1.cloned();
        let on_page = !this.path.is_empty();
        let status = if !on_page && this.loading == Loading::Failed {
            Some(self.error_label.clone())
        } else if !on_page && this.loading == Loading::Pending {
            Some(self.loading_label.clone())
        } else if !shown.is_empty()
            || (!on_page && this.search.is_some() && this.text(cx).trim().is_empty())
        {
            None
        } else {
            Some(self.empty_label.clone())
        };
        let (scroll, spoken) = (this.scroll.clone(), this.announcement.clone());
        let choose = Choose {
            palette: palette.clone(),
            state: state.clone(),
            on_select: self.on_select.clone(),
        };
        let mono = base::Theme::global(cx).tokens.typography.mono.clone();
        let rows = rows(&shown, active, &choose, &mono, &theme);
        let current = active.and_then(|active| {
            let mut commands = shown.iter().flat_map(|group| &group.commands);
            commands.nth(active).cloned()
        });
        let empty = shown.is_empty();

        div()
            .flex()
            .flex_col()
            .flex_auto()
            .min_h_0()
            .child(self.search_row(palette, state, current.zip(active), choose, window, cx))
            .child(announcement(
                (self.id.clone(), "announcement").into(),
                spoken,
            ))
            .when_some(title, |this, title| {
                this.child(
                    div()
                        .id("title")
                        .role(Role::Label)
                        .aria_value(title.clone())
                        .a11y_synthetic_children(|node| node.parent_node().set_live(Live::Polite))
                        .flex_none()
                        .px(length(metrics.space_5))
                        .pt(length(metrics.space_3))
                        .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                        .text_color(color(colors.text_strong))
                        .child(title),
                )
            })
            .when(!empty, |this| {
                this.child(
                    div()
                        .relative()
                        .flex()
                        .flex_col()
                        .min_h_0()
                        .child(
                            div()
                                .id("commands")
                                .role(Role::ListBox)
                                .aria_label(self.label.clone())
                                .flex()
                                .flex_col()
                                .min_h_0()
                                .p(length(metrics.space_2))
                                .overflow_y_scroll()
                                .track_scroll(&scroll)
                                .children(rows),
                        )
                        .child(scrollbar((self.id, "scrollbar").into(), &scroll, &theme)),
                )
            })
            .when_some(status, |this, status| {
                this.child(
                    div()
                        .id("status")
                        .role(Role::Status)
                        .aria_label(status.clone())
                        .a11y_synthetic_children(|node| node.parent_node().set_live(Live::Polite))
                        .flex_none()
                        .px(length(metrics.space_4))
                        .map(|this| {
                            if empty {
                                this.py(length(metrics.space_8))
                            } else {
                                this.py(length(metrics.space_3))
                                    .border_t_1()
                                    .border_color(color(colors.border))
                            }
                        })
                        .text_center()
                        .text_color(color(colors.text_muted))
                        .child(status),
                )
            })
            .into_any_element()
    }

    fn search_row(
        &self,
        palette: &Entity<Palette>,
        state: &Entity<OpenState>,
        current: Option<(CommandItem, usize)>,
        choose: Choose,
        window: &mut Window,
        cx: &mut App,
    ) -> impl IntoElement + use<> {
        let theme = Theme::current(window, cx);
        let (colors, metrics) = (theme.palette, theme.metrics);
        let on_page = !palette.read(cx).path.is_empty();
        let input = palette.read(cx).input.clone();
        let placeholder = self.placeholder.clone();
        input.update(cx, |input, cx| {
            if *input.presentation().placeholder() != placeholder {
                input.set_placeholder(placeholder.clone(), window, cx);
            }
            input.set_editor_style(editor_style(&theme));
            input.set_accessibility(
                InputAccessibility::new(Some(Role::TextInput))
                    .with_label(Some(placeholder.clone()))
                    .with_placeholder(Some(placeholder)),
            );
        });
        let focused = input.focus_handle(cx).is_focused(window);
        let button = |id, label: &SharedString, glyph| GlyphButton {
            id,
            label: label.clone(),
            glyph,
            size: metrics.control_height_md,
            font: metrics.font_xl.large,
        };
        let back = on_page.then(|| {
            let focus = keyed_focus(&self.id, "back-focus", window, cx);
            let palette = palette.clone();
            glyph_button(
                button("back", &self.back_label, "←"),
                &focus,
                move |window, cx| palette.update(cx, |palette, cx| palette.back(window, cx)),
                window,
                cx,
            )
        });
        let close = {
            let focus = keyed_focus(&self.id, "close-focus", window, cx);
            let state = state.clone();
            glyph_button(
                button("close", &self.close_label, "×"),
                &focus,
                move |window, cx| OpenState::set(&state, false, window, cx),
                window,
                cx,
            )
        };
        let go = |to: fn(Option<usize>, usize) -> usize| {
            let palette = palette.clone();
            move |cx: &mut App| {
                cx.stop_propagation();
                palette.update(cx, |palette, cx| palette.go(to, cx));
            }
        };
        let down = go(|current, count| current.map_or(0, |current| (current + 1) % count));
        let up = go(|current, count| current.unwrap_or(0).checked_sub(1).unwrap_or(count - 1));
        let (home, end) = (go(|_, _| 0), go(|_, count| count - 1));
        let palette = palette.clone();
        let field = div()
            .relative()
            .flex()
            .flex_1()
            .min_w_0()
            .items_center()
            .min_h(length(metrics.control_height_md))
            .px(length(metrics.space_3))
            .text_size(length(metrics.font_lg.large))
            .text_color(color(colors.text_strong))
            .cursor(CursorStyle::IBeam)
            .capture_action(move |_: &MoveDown, _, cx| down(cx))
            .capture_action(move |_: &MoveUp, _, cx| up(cx))
            .capture_action(move |_: &MoveHome, _, cx| home(cx))
            .capture_action(move |_: &MoveEnd, _, cx| end(cx))
            .on_action(move |_: &Enter, window, cx| {
                if let Some((command, index)) = &current {
                    choose.run(command, *index, window, cx);
                }
            })
            .on_action(move |_: &Backspace, window, cx| {
                palette.update(cx, |palette, cx| {
                    if palette.text(cx).is_empty() && !palette.path.is_empty() {
                        palette.back(window, cx);
                    } else {
                        cx.propagate();
                    }
                });
            })
            .child(div().flex_1().min_w_0().child(input))
            .when(focused, |this| {
                this.child(
                    div()
                        .absolute()
                        .inset(gpui::px(-2.))
                        .border_2()
                        .border_color(color(colors.focus))
                        .rounded(length(metrics.radius_md + 2.)),
                )
            });
        div()
            .flex()
            .flex_none()
            .items_center()
            .gap(length(metrics.space_2))
            .p(length(metrics.space_2))
            .border_b_1()
            .border_color(color(colors.border))
            .children(back)
            .child(field)
            .child(close)
    }
}

/// The titles and the commands. Both are rows, so that the list can scroll to a command.
fn rows(
    shown: &[CommandGroup],
    active: Option<usize>,
    choose: &Choose,
    mono: &SharedString,
    theme: &Theme,
) -> Vec<AnyElement> {
    let (palette, metrics) = (theme.palette, theme.metrics);
    let mut rows = Vec::new();
    let mut index = 0;
    for (position, group) in shown.iter().enumerate() {
        rows.push(
            div()
                .id(("title", position))
                .role(Role::Label)
                .aria_value(group.label.clone())
                .flex_none()
                .when(position > 0, |this| this.mt(length(metrics.space_2)))
                .px(length(metrics.space_3))
                .py(length(metrics.space_1_5))
                .text_size(length(metrics.font_xs.large))
                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                .text_color(color(palette.text_muted))
                .child(group.label.clone())
                .into_any_element(),
        );
        for command in &group.commands {
            rows.push(row(
                command,
                index,
                active == Some(index),
                choose,
                mono,
                theme,
            ));
            index += 1;
        }
    }
    rows
}

fn row(
    command: &CommandItem,
    index: usize,
    active: bool,
    choose: &Choose,
    mono: &SharedString,
    theme: &Theme,
) -> AnyElement {
    let (palette, metrics) = (theme.palette, theme.metrics);
    let hovered = choose.palette.clone();
    let choose = choose.clone();
    let clicked = command.clone();
    div()
        .id(("command", index))
        .test_support()
        .role(Role::ListBoxOption)
        .aria_label(command.label.clone())
        .aria_selected(active)
        .when_some(command.description.clone(), |this, description| {
            this.aria_description(description)
        })
        .when_some(command.shortcut.as_ref(), |this, keys| {
            let keys = shortcut::format(keys);
            this.a11y_synthetic_children(move |node| {
                node.parent_node().set_keyboard_shortcut(keys.clone());
            })
        })
        .flex()
        .flex_none()
        .items_center()
        .gap(length(metrics.space_3))
        .min_h(length(metrics.control_height_md))
        .px(length(metrics.space_3))
        .py(length(if command.description.is_some() {
            metrics.space_2
        } else {
            metrics.control_padding_block_md
        }))
        .rounded(length(metrics.radius_md))
        .when(active, |this| {
            this.bg(color(palette.accent_soft))
                .text_color(color(palette.text_strong))
        })
        .map(|this| {
            if command.disabled {
                this.opacity(0.55).cursor(CursorStyle::OperationNotAllowed)
            } else {
                this.cursor(CursorStyle::PointingHand)
                    .on_mouse_move(move |_, _, cx| {
                        if !active {
                            hovered.update(cx, |palette, cx| {
                                palette.active = Some(index);
                                cx.notify();
                            });
                        }
                    })
            }
        })
        // The text field keeps the focus.
        .on_any_mouse_down(|_, window, _| window.prevent_default())
        .on_click(move |_, window, cx| choose.run(&clicked, index, window, cx))
        .child(
            div()
                .flex()
                .flex_col()
                .flex_auto()
                .min_w_0()
                .gap(length(metrics.space_0_5))
                .child(
                    div()
                        .font_weight(FontWeight(FONT_WEIGHT_MEDIUM))
                        .child(command.label.clone()),
                )
                .when_some(command.description.clone(), |this, description| {
                    this.child(
                        div()
                            .text_size(length(metrics.font_sm.large))
                            .text_color(color(palette.text_muted))
                            .child(description),
                    )
                }),
        )
        .when_some(command.shortcut.as_ref(), |this, keys| {
            this.child(
                div()
                    .flex_none()
                    .border_1()
                    .border_color(color(palette.border))
                    .rounded(length(metrics.radius_xs))
                    .bg(color(palette.surface))
                    .px(length(metrics.space_1_5))
                    .py(length(metrics.space_0_5))
                    .font_family(mono.clone())
                    .text_size(length(metrics.font_xs.large))
                    .line_height(relative(metrics.line_height_snug))
                    .text_color(color(palette.text_muted))
                    .child(shortcut::format(keys)),
            )
        })
        .when(!command.groups.is_empty(), |this| {
            this.child(
                div()
                    .text_color(color(palette.text_muted))
                    .child(Icon::new(icons::CHEVRON_DOWN).size(10.).turned(0.75)),
            )
        })
        .a11y_disabled(command.disabled)
        .into_any_element()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_word_must_match() {
        let command = CommandItem::new("foundations", "Foundations")
            .description("Tokens")
            .keywords(["color", "theme"]);
        assert!(command.matches(""));
        assert!(command.matches("theme FOUND"));
        assert!(!command.matches("theme button"));
    }
}
