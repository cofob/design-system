use std::{cell::RefCell, rc::Rc};

use gpui::{
    AbsoluteLength, AnyElement, App, Bounds, ClickEvent, CursorStyle, Div, ElementId, Entity,
    FocusHandle, FontWeight, ImageSource, InteractiveElement as _, IntoElement, KeyDownEvent,
    ParentElement as _, Pixels, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, UnderlineStyle, Window, accesskit::Live, canvas, div, fill, list, point,
    prelude::FluentBuilder as _, px, relative, size,
};
use gpui_kit::base::{self, TestSupportExt as _};
use jiff::{Timestamp, ZonedDateTime, civil::Date, tz::TimeZone};

mod rows;
mod scroll;

use crate::{
    Avatar, Badge, Button, ButtonVariant, Checkbox, Icon, Link,
    components::{
        context_menu::{RowEntries, RowMenu, RowSelectHandler, is_menu_key},
        copy::announcement,
        link_item::Follow,
        menu::MenuEntry,
        scroll_area::{Scroller, inner_ring, keyboard_scroll, scroll_focus, scrollbar},
        text_flow::{line, paragraph},
        tone::Tone,
        value::toggled,
    },
    focus_ring::{focus_ring, focus_visible},
    icons,
    theme::{ROOT_FONT_SIZE, Size, Theme, color, length, shadow},
    tokens::{
        FONT_WEIGHT_BOLD, FONT_WEIGHT_NORMAL, FONT_WEIGHT_SEMIBOLD, SHADOW_MD_DARK,
        SHADOW_MD_LIGHT, SHADOW_SM_DARK, SHADOW_SM_LIGHT,
    },
};
use rows::Row;
use scroll::Memory;

/// Whether a message arrived.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ChatMessageStatus {
    Sending,
    Sent,
    Read,
    Failed,
}

/// How a message looks.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ChatMessageVariant {
    #[default]
    Message,
    /// A line in the middle, for example when a person joins.
    Event,
    /// Without a bubble, for example a sticker.
    Plain,
}

type Body = Rc<dyn Fn(&mut Window, &mut App) -> AnyElement>;

/// A message of a [`ChatThread`].
#[derive(Clone)]
pub struct ChatMessage {
    pub id: SharedString,
    pub author: SharedString,
    pub text: SharedString,
    /// The person at this computer wrote it.
    pub own: bool,
    pub status: Option<ChatMessageStatus>,
    body: Option<Body>,
    avatar: Option<ImageSource>,
    link: Option<(SharedString, SharedString, bool)>,
    on_link: Option<Follow>,
    date_time: Option<Timestamp>,
    timestamp: Option<SharedString>,
    variant: ChatMessageVariant,
    edited: bool,
}

impl ChatMessage {
    pub fn new(id: impl Into<SharedString>, author: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            author: author.into(),
            text: SharedString::default(),
            own: false,
            status: None,
            body: None,
            avatar: None,
            link: None,
            on_link: None,
            date_time: None,
            timestamp: None,
            variant: ChatMessageVariant::default(),
            edited: false,
        }
    }

    pub fn text(mut self, text: impl Into<SharedString>) -> Self {
        self.text = text.into();
        self
    }

    /// Elements in place of the text. Set the text too: screen readers say it when the message arrives. A picture, an
    /// AudioPlayer, and a VideoPlayer need a width from you, because the bubble is as wide as its content.
    pub fn body<E: IntoElement>(
        mut self,
        body: impl Fn(&mut Window, &mut App) -> E + 'static,
    ) -> Self {
        self.body = Some(Rc::new(move |window, cx| {
            body(window, cx).into_any_element()
        }));
        self
    }

    /// Shows a picture in place of the first letters of the name.
    pub fn avatar(mut self, avatar: impl Into<ImageSource>) -> Self {
        self.avatar = Some(avatar.into());
        self
    }

    /// Adds a link below the text.
    pub fn link(mut self, label: impl Into<SharedString>, href: impl Into<SharedString>) -> Self {
        self.link = Some((label.into(), href.into(), false));
        self
    }

    /// Adds a link below the text, and tells screen readers that it opens in the browser.
    pub fn external_link(
        mut self,
        label: impl Into<SharedString>,
        href: impl Into<SharedString>,
    ) -> Self {
        self.link = Some((label.into(), href.into(), true));
        self
    }

    /// Runs when the person opens the link.
    pub fn on_link(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_link = Some(Rc::new(handler));
        self
    }

    pub fn own(mut self, own: bool) -> Self {
        self.own = own;
        self
    }

    /// Shows the time, and the day above the first message of the day.
    pub fn date_time(mut self, time: Timestamp) -> Self {
        self.date_time = Some(time);
        self
    }

    /// Replaces the text of the time.
    pub fn timestamp(mut self, timestamp: impl Into<SharedString>) -> Self {
        self.timestamp = Some(timestamp.into());
        self
    }

    pub fn variant(mut self, variant: ChatMessageVariant) -> Self {
        self.variant = variant;
        self
    }

    pub fn status(mut self, status: ChatMessageStatus) -> Self {
        self.status = Some(status);
        self
    }

    pub fn edited(mut self, edited: bool) -> Self {
        self.edited = edited;
        self
    }

    /// What screen readers say for the message.
    fn name(&self) -> SharedString {
        let link = self.link.as_ref().map(|(label, _, _)| label.as_ref());
        let text: Vec<_> = [Some(self.text.as_ref()), link]
            .into_iter()
            .flatten()
            .filter(|text| !text.is_empty())
            .collect();
        if self.variant == ChatMessageVariant::Event {
            text.join(" ").into()
        } else {
            format!("{}: {}", self.author, text.join(" ")).into()
        }
    }
}

/// The messages that show the name and the picture of the author.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ChatAuthors {
    #[default]
    All,
    /// Not the own messages.
    Others,
    None,
}

/// The texts of a [`ChatThread`].
#[derive(Clone)]
pub struct ChatThreadLabels {
    pub sending: SharedString,
    pub sent: SharedString,
    pub read: SharedString,
    pub failed: SharedString,
    pub retry: SharedString,
    pub new_messages: SharedString,
    pub latest: SharedString,
    pub edited: SharedString,
    pub select: SharedString,
    /// Gets the names of the people who type now.
    pub typing: TypingLabel,
}

type TypingLabel = Rc<dyn Fn(&[SharedString]) -> SharedString>;

impl Default for ChatThreadLabels {
    fn default() -> Self {
        Self {
            sending: "Sending".into(),
            sent: "Sent".into(),
            read: "Read".into(),
            failed: "Not sent".into(),
            retry: "Retry".into(),
            new_messages: "New messages".into(),
            latest: "Latest messages".into(),
            edited: "Edited".into(),
            select: "Select message".into(),
            typing: Rc::new(|names| match names {
                [name] => format!("{name} is typing").into(),
                [first, second] => format!("{first} and {second} are typing").into(),
                [first, second, third] => {
                    format!("{first}, {second}, and {third} are typing").into()
                }
                _ => "Several people are typing".into(),
            }),
        }
    }
}

type LoadHandler = Rc<dyn Fn(&mut Window, &mut App)>;
type MessageHandler = Rc<dyn Fn(&ChatMessage, &mut Window, &mut App)>;
type MessageActions = Rc<dyn Fn(&ChatMessage, &mut Window, &mut App) -> AnyElement>;
type SelectedHandler = Rc<dyn Fn(&[SharedString], &mut Window, &mut App)>;
type FormatDate = Rc<dyn Fn(Date) -> SharedString>;
type FormatTime = Rc<dyn Fn(&ZonedDateTime) -> SharedString>;

/// Shows a message of a thread from outside, for example after a click on a quote.
#[derive(Clone, Default)]
pub struct ChatThreadHandle(Tracked);

type Tracked = Rc<RefCell<Option<Entity<Memory>>>>;

impl ChatThreadHandle {
    pub fn new() -> Self {
        Self::default()
    }

    /// Scrolls to a message, moves the focus to it, and marks it for a moment. The result is false if the thread does
    /// not have the message.
    pub fn show_message(
        &self,
        id: impl Into<SharedString>,
        window: &mut Window,
        cx: &mut App,
    ) -> bool {
        let id = id.into();
        let memory = self.0.borrow().clone();
        memory.is_some_and(|memory| memory.update(cx, |memory, cx| memory.show(&id, window, cx)))
    }
}

/// The messages of a conversation.
#[derive(IntoElement)]
pub struct ChatThread {
    id: ElementId,
    label: SharedString,
    messages: Rc<[ChatMessage]>,
    authors: ChatAuthors,
    unread_from: Option<SharedString>,
    selected: Option<Vec<SharedString>>,
    on_selected_change: Option<SelectedHandler>,
    focusable_messages: bool,
    on_load_older: Option<LoadHandler>,
    on_load_newer: Option<LoadHandler>,
    on_jump_to_end: Option<LoadHandler>,
    time_zone: TimeZone,
    format_date: FormatDate,
    format_time: FormatTime,
    typing: Vec<SharedString>,
    on_retry: Option<MessageHandler>,
    scrollable: bool,
    full_height: bool,
    max_height: Option<AbsoluteLength>,
    actions: Option<MessageActions>,
    menu: Option<RowEntries<ChatMessage>>,
    on_menu_select: Option<RowSelectHandler<ChatMessage>>,
    labels: ChatThreadLabels,
    handle: Option<ChatThreadHandle>,
}

impl ChatThread {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            messages: Rc::new([]),
            authors: ChatAuthors::default(),
            unread_from: None,
            selected: None,
            on_selected_change: None,
            focusable_messages: false,
            on_load_older: None,
            on_load_newer: None,
            on_jump_to_end: None,
            time_zone: TimeZone::UTC,
            format_date: Rc::new(|date| date.strftime("%B %-d, %Y").to_string().into()),
            format_time: Rc::new(|time| time.strftime("%-I:%M %p").to_string().into()),
            typing: Vec::new(),
            on_retry: None,
            scrollable: false,
            full_height: false,
            max_height: None,
            actions: None,
            menu: None,
            on_menu_select: None,
            labels: ChatThreadLabels::default(),
            handle: None,
        }
    }

    /// Keep many messages in an `Rc`. The thread then reads them only when they change.
    pub fn messages(mut self, messages: impl Into<Rc<[ChatMessage]>>) -> Self {
        self.messages = messages.into();
        self
    }

    pub fn authors(mut self, authors: ChatAuthors) -> Self {
        self.authors = authors;
        self
    }

    /// The first new message. A line is above it, and the thread opens there.
    pub fn unread_from(mut self, id: impl Into<SharedString>) -> Self {
        self.unread_from = Some(id.into());
        self
    }

    /// The selected messages. Each message then has a checkbox.
    pub fn selected<T: Into<SharedString>>(
        mut self,
        selected: impl IntoIterator<Item = T>,
    ) -> Self {
        self.selected = Some(selected.into_iter().map(Into::into).collect());
        self
    }

    pub fn on_selected_change(
        mut self,
        handler: impl Fn(&[SharedString], &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_selected_change = Some(Rc::new(handler));
        self
    }

    /// Arrow keys move the focus from message to message. The actions show for the message with the pointer or the focus.
    pub fn focusable_messages(mut self, focusable: bool) -> Self {
        self.focusable_messages = focusable;
        self
    }

    /// Runs near the first message. Set it while there are older messages, and add them at the start.
    pub fn on_load_older(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_load_older = Some(Rc::new(handler));
        self
    }

    /// Runs near the last message. Set it while there are later messages, and add them at the end.
    pub fn on_load_newer(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_load_newer = Some(Rc::new(handler));
        self
    }

    /// Shows a button that goes to the end, and runs before that. Show the last messages here if they are not in the
    /// list.
    pub fn on_jump_to_end(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_jump_to_end = Some(Rc::new(handler));
        self
    }

    /// The time zone of the dates and times. The default is UTC.
    pub fn time_zone(mut self, time_zone: TimeZone) -> Self {
        self.time_zone = time_zone;
        self
    }

    /// The text of a day, for example "Today". The default is like "July 19, 2026".
    pub fn format_date(mut self, format: impl Fn(Date) -> SharedString + 'static) -> Self {
        self.format_date = Rc::new(format);
        self
    }

    /// The text of the time of a message. The default is like "9:41 AM".
    pub fn format_time(
        mut self,
        format: impl Fn(&ZonedDateTime) -> SharedString + 'static,
    ) -> Self {
        self.format_time = Rc::new(format);
        self
    }

    /// Names of the people who type now.
    pub fn typing<T: Into<SharedString>>(mut self, names: impl IntoIterator<Item = T>) -> Self {
        self.typing = names.into_iter().map(Into::into).collect();
        self
    }

    /// Adds a retry button to failed messages.
    pub fn on_retry(
        mut self,
        handler: impl Fn(&ChatMessage, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_retry = Some(Rc::new(handler));
        self
    }

    /// Limits the height, keeps the end of the thread in view, and counts new messages below the view. Only the
    /// messages in the view render.
    pub fn scrollable(mut self, scrollable: bool) -> Self {
        self.scrollable = scrollable;
        self
    }

    /// Fills a container with a height, such as a [`crate::Panel`], and scrolls.
    pub fn full_height(mut self, full_height: bool) -> Self {
        self.full_height = full_height;
        self
    }

    /// The largest height of a thread that scrolls. The default is 512 pixels, and at most 70 % of the window.
    pub fn max_height(mut self, height: impl Into<AbsoluteLength>) -> Self {
        self.max_height = Some(height.into());
        self
    }

    /// An element next to each message, for example a button that opens a menu.
    pub fn actions<E: IntoElement>(
        mut self,
        actions: impl Fn(&ChatMessage, &mut Window, &mut App) -> E + 'static,
    ) -> Self {
        self.actions = Some(Rc::new(move |message, window, cx| {
            actions(message, window, cx).into_any_element()
        }));
        self
    }

    /// The items of the menu of a message. The right button opens it, and also the menu key and Shift+F10 if the
    /// messages can have the focus.
    pub fn menu(
        mut self,
        entries: impl Fn(&ChatMessage, &App) -> Vec<MenuEntry> + 'static,
    ) -> Self {
        self.menu = Some(Rc::new(entries));
        self
    }

    /// Gets the message and the selected item of its menu.
    pub fn on_menu_select(
        mut self,
        handler: impl Fn(&ChatMessage, &SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_menu_select = Some(Rc::new(handler));
        self
    }

    pub fn labels(mut self, labels: ChatThreadLabels) -> Self {
        self.labels = labels;
        self
    }

    /// Lets [`ChatThreadHandle::show_message`] scroll this thread.
    pub fn track(mut self, handle: &ChatThreadHandle) -> Self {
        self.handle = Some(handle.clone());
        self
    }
}

impl RenderOnce for ChatThread {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let scrolls = self.scrollable || self.full_height;
        let memory = window.use_keyed_state((self.id.clone(), "memory"), cx, |_, _| Memory::new());
        if let Some(handle) = &self.handle {
            *handle.0.borrow_mut() = Some(memory.clone());
        }
        memory.update(cx, |memory, cx| {
            memory.read(
                self.messages,
                &self.time_zone,
                self.unread_from.as_ref(),
                self.on_load_newer.is_some(),
                cx,
            );
        });
        let view = window.viewport_size();
        let padding = (view.width * 0.04).clamp(
            length(metrics.space_3).to_pixels(window.rem_size()),
            length(metrics.space_5).to_pixels(window.rem_size()),
        );
        let (messages, rows, focus, thread, known, unread, far, shown, received) = {
            let memory = memory.read(cx);
            (
                memory.messages.clone(),
                memory.rows.clone(),
                memory.focus.clone(),
                memory.list.clone(),
                memory.height,
                memory.unread_count,
                memory.far_from_end,
                memory.shown.clone(),
                memory.received.clone(),
            )
        };
        let count = messages.len();
        let menu = self
            .menu
            .as_ref()
            .map(|_| RowMenu::new(&self.id, window, cx));
        let menu_layer = menu
            .as_ref()
            .zip(self.menu.as_ref())
            .map(|(menu, entries)| {
                let messages = messages.clone();
                let find = move |id: &SharedString| {
                    let message = messages.iter().find(|message| message.id == *id)?;
                    Some((message.clone(), message.author.clone()))
                };
                menu.render(find, entries, self.on_menu_select, cx)
            });
        let items = Rc::new(Items {
            id: self.id.clone(),
            messages,
            rows,
            focus,
            memory: memory.clone(),
            shown,
            padding,
            authors: self.authors,
            unread_from: self.unread_from,
            selected: self.selected.map(Rc::new),
            on_selected_change: self.on_selected_change,
            focusable: self.focusable_messages,
            time_zone: self.time_zone,
            format_date: self.format_date,
            format_time: self.format_time,
            typing: self.typing,
            on_retry: self.on_retry,
            actions: self.actions,
            menu,
            labels: self.labels,
            scrolls,
        });
        let radius = if self.full_height {
            0.
        } else {
            metrics.radius_2xl
        };
        let frame = div()
            .id(self.id.clone())
            .role(Role::List)
            .aria_label(self.label)
            .relative()
            .w_full()
            .min_w_0()
            .when(!self.full_height, |this| this.max_w(length(704.)))
            .rounded(length(radius))
            .bg(color(palette.chat_canvas))
            .text_color(color(palette.text))
            .child(dots(&theme));
        if !scrolls {
            let children: Vec<_> = (0..=count)
                .map(|index| items.render(index, window, cx))
                .collect();
            return frame
                .flex()
                .flex_col()
                .children(children)
                .children(menu_layer)
                .into_any_element();
        }

        let max_height = self.max_height.map_or_else(
            || {
                length(512.)
                    .to_pixels(window.rem_size())
                    .min(view.height * 0.7)
            },
            |height| height.to_pixels(window.rem_size()),
        );
        let height = known.map_or(max_height, |height| height.min(max_height));
        let has_newer = self.on_load_newer.is_some();
        let on_jump = self.on_jump_to_end.clone();
        let settle = {
            let memory = memory.clone();
            let (older, newer) = (self.on_load_older, self.on_load_newer);
            move |_: Bounds<Pixels>, window: &mut Window, cx: &mut App| {
                let (changed, load_older, load_newer) = memory.update(cx, |memory, _| {
                    memory.settle(older.is_some(), newer.is_some())
                });
                if !changed && !load_older && !load_newer {
                    return;
                }
                let older = older.clone().filter(|_| load_older);
                let newer = newer.clone().filter(|_| load_newer);
                window.on_next_frame(move |window, cx| {
                    for handler in [older, newer].into_iter().flatten() {
                        handler(window, cx);
                    }
                    memory.update(cx, |_, cx| cx.notify());
                });
            }
        };
        let buttons = scroll_buttons(
            &self.id,
            &memory,
            &items.labels,
            (unread, far && self.on_jump_to_end.is_some()),
            move |memory, window, cx| {
                Memory::to_end(memory, has_newer, on_jump.as_ref(), window, cx);
            },
            &theme,
        );
        let ring = inner_ring(&self.id, radius, &theme, window, cx);
        let area = scroll_focus(&self.id, window, cx);
        let area_focus = area.clone();
        let focusable = self.focusable_messages;
        let bar = scrollbar(self.id.clone(), &thread, &theme);
        let frame = frame
            .map(|this| {
                if self.full_height {
                    this.h_full()
                } else {
                    this.h(height)
                }
            })
            .when(focusable, |this| {
                let memory = memory.clone();
                this.on_key_down(move |event: &KeyDownEvent, window, cx| {
                    if area.is_focused(window) {
                        first_focus(&memory, event, window, cx);
                    }
                })
            });
        keyboard_scroll(frame, &self.id, Scroller::Lazy(thread.clone()), window, cx)
            // The arrow keys reach the messages of a short thread too.
            .when(focusable, |this| {
                this.track_focus(&area_focus.tab_stop(true))
            })
            .child(
                list(thread, move |index, window, cx| {
                    items.render(index, window, cx)
                })
                .size_full(),
            )
            .child(canvas(settle, |_, (), _, _| {}).absolute().size_0())
            .child(bar)
            .children(buttons)
            .children(ring)
            .children(menu_layer)
            .children((!received.is_empty()).then(|| announcement(self.id, received)))
            .into_any_element()
    }
}

/// The button that shows the new messages, or the button that goes to the end.
fn scroll_buttons(
    id: &ElementId,
    memory: &Entity<Memory>,
    labels: &ChatThreadLabels,
    (unread, far): (usize, bool),
    to_end: impl Fn(&Entity<Memory>, &mut Window, &mut App) + 'static,
    theme: &Theme,
) -> Option<Div> {
    let metrics = theme.metrics;
    let shadow = shadow(if theme.dark {
        SHADOW_MD_DARK
    } else {
        SHADOW_MD_LIGHT
    });
    let place = div()
        .absolute()
        .left_0()
        .right_0()
        .bottom(length(metrics.space_3))
        .flex();
    let memory = memory.clone();
    if unread > 0 {
        let button = Button::new((id.clone(), "new"), labels.new_messages.clone())
            .variant(ButtonVariant::Secondary)
            .size(Size::Sm)
            .accessibility_label(format!("{} {unread}", labels.new_messages))
            .end_icon(Badge::new(unread.to_string()).tone(Tone::Accent))
            .on_click(move |_, window, cx| {
                memory.update(cx, |memory, cx| memory.show_unread(window, cx));
            });
        return Some(
            place.justify_center().child(
                div()
                    .rounded(length(metrics.radius_md))
                    .shadow(shadow)
                    .occlude()
                    .child(button),
            ),
        );
    }
    if !far {
        return None;
    }
    let side = metrics.control_height_md;
    let mut button = Button::new((id.clone(), "end"), labels.latest.clone())
        .variant(ButtonVariant::Secondary)
        .start_icon(Icon::new(icons::CHEVRON_DOWN).size(metrics.icon_3))
        .on_click(move |_, window, cx| to_end(&memory, window, cx));
    button.look.square = Some((side, side / 2.));
    Some(
        place
            .justify_end()
            .pr(length(metrics.space_4))
            .child(div().rounded_full().shadow(shadow).occlude().child(button)),
    )
}

/// The message at the edge of the view that the arrow key comes from.
fn first_focus(memory: &Entity<Memory>, event: &KeyDownEvent, window: &mut Window, cx: &mut App) {
    let up = event.keystroke.key == "up";
    if event.keystroke.modifiers.modified() || !(up || event.keystroke.key == "down") {
        return;
    }
    memory.update(cx, |memory, cx| {
        let (first, last) = memory.visible();
        let mut visible =
            (first..=last).filter(|index| memory.messages.get(*index).is_some_and(is_row));
        let index = if up {
            visible.next_back()
        } else {
            visible.next()
        };
        if let Some(index) = index {
            cx.stop_propagation();
            memory.focus_row(index, window, cx);
        }
    });
}

fn is_row(message: &ChatMessage) -> bool {
    message.variant != ChatMessageVariant::Event
}

/// The pattern of the background: two grids of small dots.
fn dots(theme: &Theme) -> impl IntoElement + use<> {
    let (strong, soft) = (
        color(theme.palette.chat_dot),
        color(theme.palette.chat_dot_soft),
    );
    canvas(
        |_, _, _| {},
        move |bounds: Bounds<Pixels>, (), window, _| {
            let side = px(2.5);
            for (step, start, color) in [(28., (5.6, 8.4), strong), (36., (28.8, 25.2), soft)] {
                let mut y = px(start.1);
                while y < bounds.size.height {
                    let mut x = px(start.0);
                    while x < bounds.size.width {
                        let origin = bounds.origin + point(x - side / 2., y - side / 2.);
                        let dot = Bounds::new(origin, size(side, side));
                        window.paint_quad(fill(dot, color).corner_radii(side / 2.));
                        x += px(step);
                    }
                    y += px(step);
                }
            }
        },
    )
    .absolute()
    .inset_0()
}

/// Everything that the messages need to render.
struct Items {
    id: ElementId,
    messages: Rc<[ChatMessage]>,
    rows: Rc<[Row]>,
    focus: Rc<Vec<FocusHandle>>,
    memory: Entity<Memory>,
    shown: Option<SharedString>,
    padding: Pixels,
    authors: ChatAuthors,
    unread_from: Option<SharedString>,
    selected: Option<Rc<Vec<SharedString>>>,
    on_selected_change: Option<SelectedHandler>,
    focusable: bool,
    time_zone: TimeZone,
    format_date: FormatDate,
    format_time: FormatTime,
    typing: Vec<SharedString>,
    on_retry: Option<MessageHandler>,
    actions: Option<MessageActions>,
    menu: Option<RowMenu>,
    labels: ChatThreadLabels,
    scrolls: bool,
}

impl Items {
    /// A message with the lines above it. After the last message is the end of the thread.
    fn render(self: &Rc<Self>, index: usize, window: &mut Window, cx: &mut App) -> AnyElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let item = div()
            .w_full()
            .min_w_0()
            .flex()
            .flex_col()
            .gap(length(metrics.space_1))
            .px(self.padding);
        let Some(message) = self.messages.get(index) else {
            return self.end(item, &theme, window).into_any_element();
        };
        let row = &self.rows[index];
        let date = row.date.map(|date| {
            let label = (self.format_date)(date);
            // The first line of the thread has no space above it.
            pill("date", label, &theme, window)
                .when(index > 0, |this| this.mt(length(metrics.space_2)))
                .mb(length(metrics.space_2))
        });
        let unread = (self.unread_from.as_ref() == Some(&message.id)).then(|| {
            let label = self.labels.new_messages.clone();
            pill("unread", label, &theme, window)
                .self_stretch()
                .my(length(metrics.space_2))
                .bg(color(theme.palette.accent_soft))
                .text_color(color(theme.palette.accent))
                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
        });
        let alone = date.is_none() && unread.is_none();
        // The other lines already have a space.
        let after_message = alone
            && index
                .checked_sub(1)
                .is_some_and(|index| is_row(&self.messages[index]));
        let message = if is_row(message) {
            self.message(index, window, cx)
                .when(row.group_start && after_message, |this| {
                    this.mt(length(metrics.space_2))
                })
                .into_any_element()
        } else {
            pill("event", message.text.clone(), &theme, window)
                .rounded(length(metrics.radius_lg))
                .when(!(index == 0 && alone), |this| {
                    this.mt(length(metrics.space_2))
                })
                .mb(length(metrics.space_2))
                .into_any_element()
        };
        item.id(ElementId::from((
            self.id.clone(),
            self.messages[index].id.clone(),
        )))
        .test_support()
        .pt(if index == 0 {
            self.padding
        } else {
            length(metrics.space_1).to_pixels(window.rem_size())
        })
        .children(date)
        .children(unread)
        .child(message)
        .into_any_element()
    }

    /// The people who type now, and the space below the messages.
    fn end(&self, item: Div, theme: &Theme, window: &Window) -> Div {
        let metrics = theme.metrics;
        let typing = (!self.typing.is_empty()).then(|| {
            let label = (self.labels.typing)(&self.typing);
            let text = color(theme.palette.text_muted);
            let dot = || {
                div()
                    .size(length(4.8 * metrics.density_scale))
                    .rounded_full()
                    .bg(text)
            };
            div()
                .id("typing")
                .role(Role::Status)
                .aria_label(label.clone())
                .a11y_synthetic_children(|node| node.parent_node().set_live(Live::Polite))
                .flex()
                .max_w_full()
                .items_center()
                .self_start()
                .gap(length(metrics.space_2))
                .mt(length(metrics.space_3))
                .px(length(metrics.space_3))
                .py(length(metrics.space_1))
                .rounded(length(metrics.radius_lg))
                .bg(color(theme.palette.surface_raised))
                .text_color(text)
                .text_size(theme.font_size(metrics.font_xs, window))
                .line_height(relative(metrics.line_height_snug))
                .child(
                    div()
                        .flex()
                        .flex_none()
                        .gap(length(3.2 * metrics.density_scale))
                        .children([dot(), dot(), dot()]),
                )
                .child(label)
        });
        item.pb(self.padding).children(typing)
    }

    fn message(
        self: &Rc<Self>,
        index: usize,
        window: &mut Window,
        cx: &mut App,
    ) -> gpui::Stateful<Div> {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let message = &self.messages[index];
        let row = &self.rows[index];
        let shows_author = match self.authors {
            ChatAuthors::All => true,
            ChatAuthors::Others => !message.own,
            ChatAuthors::None => false,
        };
        let avatar = shows_author.then(|| {
            let avatar = Avatar::new(message.author.clone()).id("avatar").alt("");
            let avatar = match &message.avatar {
                Some(image) => avatar.image(image.clone()),
                None => avatar,
            };
            div()
                .flex_none()
                .when(!row.group_end, |this| this.invisible())
                .child(avatar)
        });
        let time = self.time(message);
        let bubble = self.bubble(index, shows_author, time.clone(), window, cx);
        let focus = self.focus[index].clone();
        let has_focus = focus.contains_focused(window, cx);
        let actions = self.actions.as_ref().map(|actions| {
            let hides = self.focusable && !has_focus;
            div()
                .flex()
                .flex_none()
                .when(hides, |this| {
                    this.invisible()
                        .group_hover("message", |style| style.visible())
                })
                .child(actions(message, window, cx))
        });
        let content = div()
            .flex()
            .min_w_0()
            .max_w(length(608.))
            .items_start()
            .gap(length(metrics.space_1))
            .when(message.own, |this| this.flex_row_reverse().ml_auto())
            .child(bubble)
            .children(actions);
        let is_selected = self
            .selected
            .as_ref()
            .is_some_and(|selected| selected.contains(&message.id));
        let marked = is_selected || self.shown.as_ref() == Some(&message.id);
        let select = self.selected.as_ref().map(|_| {
            let items = self.clone();
            let mut name = format!("{}: {}", self.labels.select, message.author);
            if let Some(time) = &time {
                name = format!("{name}, {time}");
            }
            div().flex_none().self_center().child(
                Checkbox::new("select", "")
                    .without_label()
                    .accessibility_label(name)
                    .checked(is_selected)
                    .on_checked_change(move |_, window, cx| items.select(index, window, cx)),
            )
        });
        // The whole message selects.
        let cover = self.selected.as_ref().map(|_| {
            let items = self.clone();
            div()
                .id("cover")
                .absolute()
                .inset_0()
                .occlude()
                .cursor(CursorStyle::PointingHand)
                .on_click(move |_: &ClickEvent, window, cx| items.select(index, window, cx))
        });
        let ring = focus_visible(&focus, window);
        let outside = -length(metrics.space_1);
        let around = |radius: f32| {
            div()
                .absolute()
                .top(outside)
                .bottom(outside)
                .left(outside)
                .right(outside)
                .rounded(length(radius))
        };
        let takes_focus = self.focusable || self.shown.as_ref() == Some(&message.id) || {
            message.status.is_some() && self.on_retry.is_some()
        };
        let items = self.clone();
        let row = div()
            .id("row")
            .role(Role::ListItem)
            .aria_label(message.name())
            .aria_position_in_set(index + 1)
            .aria_size_of_set(self.messages.len())
            .when(takes_focus || self.scrolls, |this| {
                this.track_focus(&focus)
                    .on_key_down(move |event, window, cx| items.key(index, event, window, cx))
            })
            .group("message")
            .relative()
            .flex()
            .w_full()
            .min_w_0()
            .items_end()
            .gap(length(metrics.space_2))
            .when(marked, |this| {
                this.child(around(metrics.radius_lg).bg(color(palette.accent_soft)))
            })
            .children(select)
            .map(|this| {
                if message.own {
                    this.child(content).children(avatar)
                } else {
                    this.children(avatar).child(content)
                }
            })
            .children(cover)
            .when(ring, |this| {
                this.child(
                    around(metrics.radius_lg)
                        .border(px(metrics.focus_width))
                        .border_color(color(palette.focus)),
                )
            });
        match &self.menu {
            Some(menu) => menu.attach(row, &message.id),
            None => row,
        }
    }

    fn time(&self, message: &ChatMessage) -> Option<SharedString> {
        message.timestamp.clone().or_else(|| {
            let time = message.date_time?;
            Some((self.format_time)(
                &time.to_zoned_datetime(self.time_zone.clone()),
            ))
        })
    }

    /// Moves the focus from message to message.
    fn key(&self, index: usize, event: &KeyDownEvent, window: &mut Window, cx: &mut App) {
        let key = &event.keystroke;
        if let Some(menu) = &self.menu
            && is_menu_key(event)
        {
            cx.stop_propagation();
            menu.open_at_row(&self.messages[index].id, cx);
            return;
        }
        if !self.focusable || key.modifiers.modified() || !self.focus[index].is_focused(window) {
            return;
        }
        let next = match key.key.as_str() {
            "up" => self.messages[..index].iter().rposition(is_row),
            "down" => self.messages[index + 1..]
                .iter()
                .position(is_row)
                .map(|next| index + 1 + next),
            _ => return,
        };
        cx.stop_propagation();
        if let Some(next) = next {
            self.memory
                .update(cx, |memory, cx| memory.focus_row(next, window, cx));
        }
    }

    fn select(&self, index: usize, window: &mut Window, cx: &mut App) {
        if let (Some(selected), Some(handler)) = (&self.selected, &self.on_selected_change) {
            let next = toggled(selected, &self.messages[index].id);
            handler(&next, window, cx);
        }
    }

    fn bubble(
        &self,
        index: usize,
        shows_author: bool,
        time: Option<SharedString>,
        window: &mut Window,
        cx: &mut App,
    ) -> Div {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let message = &self.messages[index];
        let row = &self.rows[index];
        let author = (row.group_start && shows_author).then(|| {
            line(
                "author",
                div()
                    .flex()
                    .when(message.own, |this| this.justify_end())
                    .mb(length(metrics.space_1))
                    .text_color(color(palette.accent))
                    .text_size(theme.font_size(metrics.font_sm, window))
                    .font_weight(FontWeight(FONT_WEIGHT_BOLD)),
                message.author.clone().into(),
            )
        });
        let text = match &message.body {
            Some(body) => Some(body(window, cx)),
            None if message.text.is_empty() => None,
            None => Some(
                paragraph("text", div().min_w_0(), vec![message.text.clone().into()])
                    .into_any_element(),
            ),
        };
        let link = message.link.clone().map(|(label, href, external)| {
            let link = Link::new("link", label).href(href).external(external);
            match message.on_link.clone() {
                Some(on_link) => link.on_click(move |event, window, cx| on_link(event, window, cx)),
                None => link,
            }
        });
        let meta = self.meta(index, time, &theme, window, cx);
        let after = if message.body.is_some() {
            metrics.space_2
        } else {
            metrics.space_1
        };
        let bubble = div()
            .min_w_0()
            .flex()
            .flex_col()
            .line_height(relative(metrics.line_height_normal))
            .children(author)
            .children(text)
            .children(link.map(|link| div().flex().child(link)))
            .children(meta.map(|meta| meta.mt(length(after))));
        if message.variant == ChatMessageVariant::Plain {
            return bubble;
        }
        let (round, sharp) = (length(metrics.radius_xl), length(metrics.radius_sm));
        let top = if row.group_start { round } else { sharp };
        let end = |own: bool| {
            if own || !row.group_end { sharp } else { round }
        };
        bubble
            .rounded_t(top)
            .rounded_bl(end(!message.own))
            .rounded_br(end(message.own))
            .bg(color(if message.own {
                palette.accent_soft
            } else {
                palette.surface_raised
            }))
            .shadow(shadow(if theme.dark {
                SHADOW_SM_DARK
            } else {
                SHADOW_SM_LIGHT
            }))
            .px(length(metrics.space_4))
            .py(length(metrics.space_2))
    }

    /// The time and the status below the text.
    fn meta(
        &self,
        index: usize,
        time: Option<SharedString>,
        theme: &Theme,
        window: &mut Window,
        cx: &mut App,
    ) -> Option<Div> {
        let (palette, metrics) = (theme.palette, theme.metrics);
        let message = &self.messages[index];
        let edited = message.edited.then(|| self.labels.edited.clone());
        if time.is_none() && edited.is_none() && message.status.is_none() {
            return None;
        }
        let status = message.status.map(|status| {
            let label = match status {
                ChatMessageStatus::Sending => &self.labels.sending,
                ChatMessageStatus::Sent => &self.labels.sent,
                ChatMessageStatus::Read => &self.labels.read,
                ChatMessageStatus::Failed => &self.labels.failed,
            };
            let live = match status {
                ChatMessageStatus::Sent | ChatMessageStatus::Read => Live::Off,
                _ => Live::Polite,
            };
            div()
                .id("status")
                .role(Role::Status)
                .aria_label(label.clone())
                .a11y_synthetic_children(move |node| node.parent_node().set_live(live))
                .when(status == ChatMessageStatus::Failed, |this| {
                    this.text_color(color(palette.danger))
                })
                .child(label.clone())
        });
        let retry = self
            .on_retry
            .clone()
            .filter(|_| message.status == Some(ChatMessageStatus::Failed))
            .map(|on_retry| {
                let focus = window
                    .use_keyed_state("retry-focus", cx, |_, cx| cx.focus_handle())
                    .read(cx)
                    .clone();
                let (row, message) = (self.focus[index].clone(), message.clone());
                let text = color(palette.accent);
                let mut label = div()
                    .text_color(text)
                    .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    .child(self.labels.retry.clone());
                label.text_style().underline = Some(UnderlineStyle {
                    thickness: px(1.),
                    color: Some(text),
                    wavy: false,
                });
                let button = base::Button::new("retry")
                    .accessibility_label(self.labels.retry.clone())
                    .track_focus(&focus)
                    .min_w(length(24.))
                    .min_h(length(24.))
                    .cursor(CursorStyle::PointingHand)
                    .line_height(relative(metrics.line_height_snug))
                    .on_click(move |_, window, cx| {
                        // The button goes away, so the message keeps the focus.
                        window.focus(&row, cx);
                        on_retry(&message, window, cx);
                    })
                    .child(label);
                focus_ring(
                    button,
                    focus_visible(&focus, window),
                    length(metrics.radius_xs),
                    theme,
                )
            });
        Some(
            div()
                .flex()
                .flex_wrap()
                .items_center()
                .justify_end()
                .gap_x(length(metrics.space_2))
                .text_color(color(palette.text_muted))
                .text_size(theme.font_size(metrics.font_xs, window))
                .font_weight(FontWeight(FONT_WEIGHT_NORMAL))
                .line_height(relative(metrics.line_height_snug))
                .children(edited.map(|edited| line("edited", div(), edited.into())))
                .children(time.map(|time| line("time", div(), time.into())))
                .children(status)
                .children(retry),
        )
    }
}

/// A short text in the middle of the thread.
fn pill(
    id: &'static str,
    label: SharedString,
    theme: &Theme,
    window: &Window,
) -> gpui::Stateful<Div> {
    let metrics = theme.metrics;
    let size = theme.font_size(metrics.font_xs, window);
    let height = size.0 * ROOT_FONT_SIZE * metrics.line_height_snug + 2. * metrics.space_1;
    line(
        id,
        div()
            .self_center()
            .max_w_full()
            .px(length(metrics.space_3))
            .py(length(metrics.space_1))
            .rounded(length(height / 2.))
            .bg(color(theme.palette.surface_raised))
            .text_color(color(theme.palette.text_muted))
            .text_size(size)
            .line_height(relative(metrics.line_height_snug))
            .text_center(),
        label.into(),
    )
}
