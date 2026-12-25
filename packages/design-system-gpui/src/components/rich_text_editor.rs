mod markdown;

use std::rc::Rc;

use gpui::{
    AnyElement, App, AppContext as _, ClickEvent, CursorStyle, Entity, FocusHandle, Focusable as _,
    FontStyle, FontWeight, HighlightStyle, InteractiveElement as _, IntoElement, KeyDownEvent,
    Modifiers, MouseButton, ParentElement as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, UnderlineStyle, Window, div,
    prelude::FluentBuilder as _, px,
};
use gpui_kit::base::input::{Enter, InputAccessibility, InputBase, Redo, TextDecoration, Undo};

use crate::{
    Button, ButtonVariant, DropdownMenu, Icon, IconButton, IconButtonSize, MenuItem, Popover,
    TextField, TextFieldState,
    components::{
        button::Look,
        field::{Count, FieldProps, control_box, field_props},
        text_field::editor_style,
        text_marks::apply_edit,
        text_state::TextareaState,
        tooltip::Side,
    },
    focus_ring::focus_ring,
    icons,
    theme::{ROOT_FONT_SIZE, Size, Theme, color, length},
    tokens::{FONT_WEIGHT_BOLD, FONT_WEIGHT_MEDIUM, FONT_WEIGHT_SEMIBOLD},
};
use markdown::{Block, Document, Edit, Mark, complete_url, parse};

/// A format of a [`RichTextEditor`]. Paragraphs are always there.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum RichTextFormat {
    Heading,
    Bold,
    Italic,
    Code,
    Link,
    BulletList,
    OrderedList,
}

impl RichTextFormat {
    /// All formats in the order of the toolbar.
    pub const ALL: [Self; 7] = [
        Self::Heading,
        Self::Bold,
        Self::Italic,
        Self::Code,
        Self::Link,
        Self::BulletList,
        Self::OrderedList,
    ];
}

type ButtonHandler = Rc<dyn Fn(&mut Window, &mut App)>;

/// A button of the application in the toolbar of a [`RichTextEditor`].
#[derive(Clone)]
pub struct RichTextToolbarButton {
    label: SharedString,
    icon: Rc<[u8]>,
    on_click: ButtonHandler,
}

/// An item in the toolbar of a [`RichTextEditor`].
#[derive(Clone)]
pub enum RichTextToolbarItem {
    Undo,
    Redo,
    Format(RichTextFormat),
    Button(RichTextToolbarButton),
}

impl RichTextToolbarItem {
    /// A button of the application. The icon is the text of an SVG file. [`TextareaState::insert`] writes text at
    /// the caret.
    pub fn button(
        label: impl Into<SharedString>,
        icon: impl AsRef<[u8]>,
        on_click: impl Fn(&mut Window, &mut App) + 'static,
    ) -> Self {
        Self::Button(RichTextToolbarButton {
            label: label.into(),
            icon: icon.as_ref().into(),
            on_click: Rc::new(on_click),
        })
    }
}

impl From<RichTextFormat> for RichTextToolbarItem {
    fn from(format: RichTextFormat) -> Self {
        Self::Format(format)
    }
}

/// The texts of a [`RichTextEditor`].
#[derive(Clone, Debug)]
pub struct RichTextEditorLabels {
    pub toolbar: SharedString,
    pub undo: SharedString,
    pub redo: SharedString,
    /// The name of the menu with the headings.
    pub heading: SharedString,
    /// Text that is not a heading.
    pub paragraph: SharedString,
    /// `{level}` becomes the level.
    pub heading_level: SharedString,
    pub bold: SharedString,
    pub italic: SharedString,
    pub code: SharedString,
    pub link: SharedString,
    pub bullet_list: SharedString,
    pub ordered_list: SharedString,
    pub url: SharedString,
    pub apply: SharedString,
    pub remove: SharedString,
    pub invalid_url: SharedString,
    /// `{count}` and `{max}` become the numbers.
    pub counter: SharedString,
}

impl Default for RichTextEditorLabels {
    fn default() -> Self {
        Self {
            toolbar: "Formatting".into(),
            undo: "Undo".into(),
            redo: "Redo".into(),
            heading: "Text style".into(),
            paragraph: "Text".into(),
            heading_level: "Heading {level}".into(),
            bold: "Bold".into(),
            italic: "Italic".into(),
            code: "Code".into(),
            link: "Link".into(),
            bullet_list: "Bulleted list".into(),
            ordered_list: "Numbered list".into(),
            url: "URL".into(),
            apply: "Apply".into(),
            remove: "Remove".into(),
            invalid_url: "Enter a valid URL.".into(),
            counter: "{count} of {max} characters".into(),
        }
    }
}

/// Text input with formats. The value is Markdown.
///
/// The marks of Markdown stay visible in a muted color, and headings have the size of the text. The editor shows
/// headings, lists, links, bold, italic, and code. Tables, pictures, and task boxes stay as text. An empty line starts
/// a new paragraph, as in Markdown.
#[derive(IntoElement)]
pub struct RichTextEditor {
    state: Entity<TextareaState>,
    props: FieldProps,
    placeholder: Option<SharedString>,
    rows: Option<usize>,
    max_rows: Option<usize>,
    read_only: bool,
    formats: Vec<RichTextFormat>,
    heading_levels: Vec<u8>,
    toolbar: Option<Vec<Vec<RichTextToolbarItem>>>,
    labels: RichTextEditorLabels,
    link_protocols: Vec<SharedString>,
}

field_props!(RichTextEditor);

impl RichTextEditor {
    pub fn new(state: &Entity<TextareaState>) -> Self {
        Self {
            state: state.clone(),
            props: FieldProps::default(),
            placeholder: None,
            rows: None,
            max_rows: None,
            read_only: false,
            formats: RichTextFormat::ALL.into(),
            heading_levels: vec![1, 2, 3],
            toolbar: None,
            labels: RichTextEditorLabels::default(),
            link_protocols: ["http", "https", "mailto", "tel"].map(Into::into).into(),
        }
    }

    pub fn placeholder(mut self, placeholder: impl Into<SharedString>) -> Self {
        self.placeholder = Some(placeholder.into());
        self
    }

    /// The lines that are visible without text. The default follows the size.
    pub fn rows(mut self, rows: usize) -> Self {
        self.rows = Some(rows);
        self
    }

    /// The most lines that are visible. Without it the editor grows with the text.
    pub fn max_rows(mut self, max_rows: usize) -> Self {
        self.max_rows = Some(max_rows);
        self
    }

    /// The text can be selected and copied, but not changed. There is no toolbar.
    pub fn read_only(mut self, read_only: bool) -> Self {
        self.read_only = read_only;
        self
    }

    /// The formats in the toolbar and for the keyboard. The default is all of them. Other formats stay in the text.
    pub fn formats(mut self, formats: impl IntoIterator<Item = RichTextFormat>) -> Self {
        self.formats = formats.into_iter().collect();
        self
    }

    /// The levels in the menu of headings, from 1 to 6. The default is 1 to 3.
    pub fn heading_levels(mut self, levels: impl IntoIterator<Item = u8>) -> Self {
        self.heading_levels = levels
            .into_iter()
            .filter(|level| (1..=6).contains(level))
            .collect();
        self.heading_levels.sort_unstable();
        self.heading_levels.dedup();
        self
    }

    /// The groups of the toolbar. An empty list shows no toolbar.
    pub fn toolbar(mut self, groups: impl IntoIterator<Item = Vec<RichTextToolbarItem>>) -> Self {
        self.toolbar = Some(groups.into_iter().collect());
        self
    }

    pub fn labels(mut self, labels: RichTextEditorLabels) -> Self {
        self.labels = labels;
        self
    }

    /// The protocols that a new link can have. The default is http, https, mailto, and tel.
    pub fn link_protocols<T: Into<SharedString>>(
        mut self,
        protocols: impl IntoIterator<Item = T>,
    ) -> Self {
        self.link_protocols = protocols.into_iter().map(Into::into).collect();
        self
    }

    fn default_toolbar() -> Vec<Vec<RichTextToolbarItem>> {
        use RichTextFormat::{Bold, BulletList, Code, Heading, Italic, Link, OrderedList};
        vec![
            vec![RichTextToolbarItem::Undo, RichTextToolbarItem::Redo],
            vec![Heading.into()],
            [Bold, Italic, Code, Link].map(Into::into).into(),
            [BulletList, OrderedList].map(Into::into).into(),
        ]
    }

    /// The groups without the formats that are not allowed.
    fn groups(&self) -> Vec<Vec<RichTextToolbarItem>> {
        let allowed = |item: &RichTextToolbarItem| match item {
            RichTextToolbarItem::Format(RichTextFormat::Heading) => {
                self.formats.contains(&RichTextFormat::Heading) && !self.heading_levels.is_empty()
            }
            RichTextToolbarItem::Format(format) => self.formats.contains(format),
            _ => true,
        };
        let groups = self.toolbar.clone().unwrap_or_else(Self::default_toolbar);
        groups
            .into_iter()
            .map(|group| group.into_iter().filter(allowed).collect::<Vec<_>>())
            .filter(|group| !group.is_empty())
            .collect()
    }
}

/// The text that is on the screen with its formats.
struct Shown {
    text: SharedString,
    document: Rc<Document>,
}

impl Shown {
    fn new(text: SharedString) -> Self {
        let document = parse(&text).into();
        Self { text, document }
    }
}

/// The form with the address of a link.
struct LinkForm {
    open: bool,
    invalid: bool,
    field: Entity<TextFieldState>,
}

fn inline_mark(format: RichTextFormat) -> Option<Mark> {
    match format {
        RichTextFormat::Bold => Some(Mark::Bold),
        RichTextFormat::Italic => Some(Mark::Italic),
        RichTextFormat::Code => Some(Mark::Code),
        _ => None,
    }
}

/// Changes the text in one step of the history. A text that would be too long stays as it is.
fn change(
    state: &Entity<TextareaState>,
    window: &mut Window,
    cx: &mut App,
    edit: impl FnOnce(&Document, &str, std::ops::Range<usize>) -> Option<Edit>,
) -> bool {
    let (input, max_length) = {
        let state = state.read(cx);
        (state.input.clone(), state.max_length)
    };
    input.update(cx, |input, cx| {
        if !input.is_editable() || input.is_composing() {
            return false;
        }
        let text = input.value();
        let Some(edit) = edit(&parse(&text), &text, input.selected_range()) else {
            return false;
        };
        let added = edit.text.chars().count();
        let removed = text[edit.range.clone()].chars().count();
        let rest = text.chars().count() - removed;
        if added > removed && max_length.is_some_and(|max| rest + added > max) {
            return false;
        }
        apply_edit(input, edit.range, edit.text, edit.selection, window, cx);
        true
    })
}

fn toggle(
    state: &Entity<TextareaState>,
    format: RichTextFormat,
    window: &mut Window,
    cx: &mut App,
) {
    change(
        state,
        window,
        cx,
        |document, text, selection| match format {
            RichTextFormat::BulletList => document.set_block(text, selection, Block::Bullet),
            RichTextFormat::OrderedList => document.set_block(text, selection, Block::Ordered(1)),
            format => document.toggle(text, selection, inline_mark(format)?),
        },
    );
}

/// The format of a key press, with the shortcuts of the web.
fn shortcut_format(event: &KeyDownEvent, cx: &App) -> Option<RichTextFormat> {
    let (key, modifiers) = (event.keystroke.key.as_str(), event.keystroke.modifiers);
    let plain = Modifiers {
        shift: false,
        ..modifiers
    };
    if plain != Modifiers::secondary_key(cx) {
        return None;
    }
    // Some systems report the sign of the key with Shift, and not the digit.
    match (key, modifiers.shift) {
        ("b", false) => Some(RichTextFormat::Bold),
        ("i", false) => Some(RichTextFormat::Italic),
        ("e", false) => Some(RichTextFormat::Code),
        ("k", false) => Some(RichTextFormat::Link),
        ("7", true) | ("&", _) => Some(RichTextFormat::OrderedList),
        ("8", true) | ("*", _) => Some(RichTextFormat::BulletList),
        _ => None,
    }
}

fn shortcut(format: RichTextFormat) -> Option<&'static str> {
    match format {
        RichTextFormat::Heading => None,
        RichTextFormat::Bold => Some("mod+b"),
        RichTextFormat::Italic => Some("mod+i"),
        RichTextFormat::Code => Some("mod+e"),
        RichTextFormat::Link => Some("mod+k"),
        RichTextFormat::BulletList => Some("mod+shift+8"),
        RichTextFormat::OrderedList => Some("mod+shift+7"),
    }
}

/// How the formats look in the text. A disabled text has only one color.
fn decorations(document: &Document, disabled: bool, theme: &Theme) -> Vec<TextDecoration> {
    let palette = theme.palette;
    let muted = HighlightStyle::color(color(palette.text_muted));
    let strong = |weight| HighlightStyle {
        color: Some(color(palette.text_strong)),
        font_weight: Some(FontWeight(weight)),
        ..Default::default()
    };
    let code = HighlightStyle {
        // The muted surface has the color of the field in the dark theme.
        background_color: Some(color(palette.text).opacity(0.08)),
        ..Default::default()
    };
    let mut all = Vec::new();
    for line in &document.lines {
        let content = line.prefix.end..line.range.end;
        match line.block {
            Block::Heading(_) => all.push((content, strong(FONT_WEIGHT_SEMIBOLD))),
            Block::Code => all.push((content, code)),
            _ => {}
        }
        all.push((line.prefix.clone(), muted));
    }
    for span in &document.spans {
        let style = match span.mark {
            Mark::Bold => strong(FONT_WEIGHT_BOLD),
            Mark::Italic => HighlightStyle {
                font_style: Some(FontStyle::Italic),
                ..Default::default()
            },
            Mark::Code => code,
            Mark::Link => HighlightStyle {
                color: Some(color(palette.accent)),
                underline: Some(UnderlineStyle {
                    thickness: px(1.),
                    ..Default::default()
                }),
                ..Default::default()
            },
        };
        all.push((span.content(), style));
    }
    // The marks are above the formats around them.
    for span in &document.spans {
        all.push((span.open.clone(), muted));
        all.push((span.close.clone(), muted));
    }
    all.into_iter()
        .filter(|(range, _)| !range.is_empty())
        .map(|(range, mut style)| {
            if disabled {
                style.color = None;
            }
            TextDecoration::new(range, style)
        })
        .collect()
}

impl RenderOnce for RichTextEditor {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let id = self.state.entity_id();
        let (input, max_length) = {
            let state = self.state.read(cx);
            (state.input.clone(), state.max_length)
        };
        let (read_only, disabled) = (self.read_only, self.props.is_disabled());
        let size = self.props.size;
        let (min_height, padding_block, padding_inline) = match size {
            Size::Sm => (96., metrics.space_2, metrics.space_3),
            Size::Md => (160., metrics.space_3, metrics.space_3),
            Size::Lg => (224., metrics.space_4, metrics.space_4),
        };
        let font_size = theme.control_font_size(size);
        let line = font_size.0 * ROOT_FONT_SIZE * LINE_HEIGHT;
        let rows = self.rows.unwrap_or_else(|| {
            ((min_height * metrics.density_scale - 2. * padding_block) / line).round() as usize
        });
        let rows = (rows.max(1), self.max_rows.unwrap_or(usize::MAX));

        let text = input.read(cx).value();
        let shown = window.use_keyed_state(("rich-text", id), cx, |_, _| Shown::new(text.clone()));
        if shown.read(cx).text != text {
            shown.update(cx, |shown, _| *shown = Shown::new(text.clone()));
        }
        let document = shown.read(cx).document.clone();
        let applied = window.use_keyed_state(("rich-text-rows", id), cx, |_, _| None);
        let placeholder = self.placeholder.clone().unwrap_or_default();
        let name = self.props.text_input_name();
        input.update(cx, |input, cx| {
            input.set_disabled(disabled, cx);
            input.set_readonly(read_only, cx);
            if *applied.read(cx) != Some(rows) {
                input.set_auto_grow(rows.0, rows.1.max(rows.0), cx);
                applied.update(cx, |applied, _| *applied = Some(rows));
            }
            if *input.presentation().placeholder() != placeholder {
                input.set_placeholder(placeholder.clone(), window, cx);
            }
            input.set_decorations(decorations(&document, disabled, &theme), cx);
            input.set_editor_style(editor_style(&theme));
            input.set_accessibility(
                InputAccessibility::new(Some(Role::MultilineTextInput))
                    .with_label(Some(name))
                    .with_placeholder((!placeholder.is_empty()).then_some(placeholder)),
            );
        });
        let focus = input.focus_handle(cx);
        let ring = focus.is_focused(window);
        let count = max_length.map(|max_length| Count {
            text: self
                .labels
                .counter
                .replace("{count}", &text.chars().count().to_string())
                .replace("{max}", &max_length.to_string())
                .into(),
            label: None,
        });

        let form = window.use_keyed_state(("rich-text-link", id), cx, |window, cx| LinkForm {
            open: false,
            invalid: false,
            field: cx.new(|cx| TextFieldState::new(window, cx)),
        });
        let groups = self.groups();
        let has_link = groups
            .iter()
            .flatten()
            .any(|item| matches!(item, RichTextToolbarItem::Format(RichTextFormat::Link)));
        let toolbar = (!groups.is_empty() && !read_only).then(|| {
            Toolbar {
                state: &self.state,
                text: &text,
                document: &document,
                form: &form,
                labels: &self.labels,
                heading_levels: &self.heading_levels,
                protocols: self.link_protocols.clone().into(),
                disabled,
                theme: &theme,
            }
            .render(groups, window, cx)
        });

        let formats = self.formats.clone();
        let frame = InputBase::new(("rich-text-editor", id))
            .semantic_owner(input.entity_id())
            .disabled(disabled);
        let control = control_box(frame, size, self.props.is_invalid(), disabled, &theme)
            .flex_col()
            .items_stretch()
            .children(toolbar)
            .child(
                div()
                    .id("text")
                    .px(length(padding_inline))
                    .py(length(padding_block))
                    .line_height(length(line))
                    .cursor(if disabled {
                        CursorStyle::OperationNotAllowed
                    } else {
                        CursorStyle::IBeam
                    })
                    .on_mouse_down(MouseButton::Left, {
                        let focus = focus.clone();
                        move |_, window, cx| {
                            if !disabled && !window.default_prevented() {
                                window.prevent_default();
                                focus.focus(window, cx);
                            }
                        }
                    })
                    .capture_action({
                        let state = self.state.clone();
                        move |action: &Enter, window, cx| {
                            if !action.secondary
                                && !action.shift
                                && change(&state, window, cx, Document::enter)
                            {
                                cx.stop_propagation();
                            }
                        }
                    })
                    .on_key_down({
                        let state = self.state.clone();
                        move |event, window, cx| {
                            let Some(format) = shortcut_format(event, cx) else {
                                return;
                            };
                            if !formats.contains(&format)
                                || !state.read(cx).input.read(cx).is_editable()
                            {
                                return;
                            }
                            if format != RichTextFormat::Link {
                                cx.stop_propagation();
                                toggle(&state, format, window, cx);
                            } else if has_link {
                                cx.stop_propagation();
                                LinkForm::open(&form, &state, window, cx);
                            }
                        }
                    })
                    .child(input),
            );
        self.props
            .field(Some(&focus))
            .tall(&theme)
            .count(count)
            .child(focus_ring(control, ring, length(metrics.radius_md), &theme))
    }
}

/// The lines of the text have more space than the lines of other fields.
const LINE_HEIGHT: f32 = 1.75;

impl LinkForm {
    /// Shows the form with the address of the link at the caret.
    fn open(form: &Entity<Self>, state: &Entity<TextareaState>, window: &mut Window, cx: &mut App) {
        let url = {
            let input = state.read(cx).input.read(cx);
            let text = input.value();
            let selection = input.selected_range();
            parse(&text)
                .link(&text, &selection)
                .unwrap_or_default()
                .to_string()
        };
        let field = form.read(cx).field.clone();
        field.update(cx, |field, cx| {
            field.set_value(url, window, cx);
            field.select_all(window, cx);
        });
        form.update(cx, |form, cx| {
            form.open = true;
            form.invalid = false;
            cx.notify();
        });
        window.refresh();
    }

    fn close(form: &Entity<Self>, cx: &mut App) {
        form.update(cx, |form, cx| {
            form.open = false;
            cx.notify();
        });
    }
}

/// The focus of a button in the toolbar.
struct ItemFocus {
    handle: FocusHandle,
    tab_stop: bool,
}

impl ItemFocus {
    fn apply(self, look: &mut Look) {
        look.focus = Some(self.handle);
        look.skipped_by_tab = !self.tab_stop;
    }
}

struct Toolbar<'a> {
    state: &'a Entity<TextareaState>,
    text: &'a str,
    document: &'a Document,
    form: &'a Entity<LinkForm>,
    labels: &'a RichTextEditorLabels,
    heading_levels: &'a [u8],
    protocols: Rc<[SharedString]>,
    disabled: bool,
    theme: &'a Theme,
}

impl Toolbar<'_> {
    fn render(
        &self,
        groups: Vec<Vec<RichTextToolbarItem>>,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let metrics = self.theme.metrics;
        let count = groups.iter().map(Vec::len).sum();
        let handles =
            window.use_keyed_state(("rich-text-toolbar", self.state.entity_id()), cx, |_, _| {
                (Vec::<FocusHandle>::new(), 0_usize)
            });
        handles.update(cx, |(handles, _), cx| {
            while handles.len() < count {
                handles.push(cx.focus_handle());
            }
            handles.truncate(count);
        });
        // Tab stops at one button, the last one that had the focus.
        if let Some(index) = handles
            .read(cx)
            .0
            .iter()
            .position(|handle| handle.is_focused(window))
        {
            handles.update(cx, |(_, stop), _| *stop = index);
        }
        let (all, stop) = handles.read(cx).clone();
        let stop = stop.min(count - 1);
        let mut focuses = all
            .clone()
            .into_iter()
            .enumerate()
            .map(|(index, handle)| ItemFocus {
                handle,
                tab_stop: index == stop,
            });
        let mut rows = Vec::new();
        for group in groups {
            let mut row = div().flex().flex_wrap().gap(length(metrics.space_0_5));
            for (item, focus) in group.into_iter().zip(focuses.by_ref()) {
                row = row.child(self.item(item, focus, window, cx));
            }
            rows.push(row);
        }
        div()
            .id("toolbar")
            .role(Role::Toolbar)
            .aria_label(self.labels.toolbar.clone())
            .flex()
            .flex_wrap()
            .gap_x(length(metrics.space_3))
            .gap_y(length(metrics.space_1))
            .p(length(metrics.space_1))
            .border_b_1()
            .border_color(color(self.theme.palette.border))
            .cursor(CursorStyle::Arrow)
            .on_key_down(move |event, window, cx| {
                if event.keystroke.modifiers.modified() {
                    return;
                }
                let Some(place) = all.iter().position(|handle| handle.is_focused(window)) else {
                    return;
                };
                let next = match event.keystroke.key.as_str() {
                    "right" => (place + 1) % count,
                    "left" => (place + count - 1) % count,
                    "home" => 0,
                    "end" => count - 1,
                    _ => return,
                };
                cx.stop_propagation();
                all[next].focus(window, cx);
            })
            .children(rows)
            .into_any_element()
    }

    /// Runs a command of a button. After a click the person goes on with the text.
    fn command(
        &self,
        run: impl Fn(&mut Window, &mut App) + 'static,
    ) -> impl Fn(&ClickEvent, &mut Window, &mut App) + 'static {
        let state = self.state.clone();
        move |event, window, cx| {
            run(window, cx);
            if matches!(event, ClickEvent::Mouse(_)) {
                state.update(cx, |state, cx| state.focus(window, cx));
            }
        }
    }

    fn button(
        &self,
        id: impl Into<SharedString>,
        label: SharedString,
        icon: impl AsRef<[u8]>,
        pressed: Option<bool>,
        focus: ItemFocus,
    ) -> IconButton {
        let palette = self.theme.palette;
        let mut button = IconButton::new((self.id(), id.into()), label)
            .icon(Icon::new(icon))
            .variant(ButtonVariant::Ghost)
            .size(IconButtonSize::Sm)
            .tooltip(Side::Top)
            .disabled(self.disabled);
        if let Some(pressed) = pressed {
            button = button.pressed(pressed);
        }
        let look = button.look();
        focus.apply(look);
        if pressed == Some(true) {
            look.text = Some(color(palette.accent));
            look.background = Some(color(palette.accent_soft));
        } else {
            look.text = Some(color(palette.text_muted));
            look.hover = Some(color(palette.surface_muted));
        }
        button
    }

    fn id(&self) -> gpui::ElementId {
        ("rich-text-item", self.state.entity_id()).into()
    }

    fn item(
        &self,
        item: RichTextToolbarItem,
        focus: ItemFocus,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let labels = self.labels;
        let state = self.state.clone();
        let history = |undo: bool| {
            let state = state.clone();
            self.command(move |window, cx| {
                let focus = state.focus_handle(cx);
                if undo {
                    focus.dispatch_action(&Undo, window, cx);
                } else {
                    focus.dispatch_action(&Redo, window, cx);
                }
            })
        };
        let format = match item {
            RichTextToolbarItem::Undo => {
                return self
                    .button("undo", labels.undo.clone(), icons::UNDO, None, focus)
                    .shortcut("mod+z")
                    .on_click(history(true))
                    .into_any_element();
            }
            RichTextToolbarItem::Redo => {
                return self
                    .button("redo", labels.redo.clone(), icons::REDO, None, focus)
                    .shortcut("mod+shift+z")
                    .on_click(history(false))
                    .into_any_element();
            }
            RichTextToolbarItem::Button(button) => {
                let id = format!("button-{}", button.label);
                return self
                    .button(id, button.label, button.icon, None, focus)
                    .on_click(move |_, window, cx| (button.on_click)(window, cx))
                    .into_any_element();
            }
            RichTextToolbarItem::Format(format) => format,
        };
        let selection = self.state.read(cx).input.read(cx).selected_range();
        let block = self.document.block(&selection);
        let marked = |mark| self.document.is_active(self.text, &selection, mark);
        let (label, icon, pressed) = match format {
            RichTextFormat::Heading => return self.headings(block, focus),
            RichTextFormat::Bold => (&labels.bold, icons::BOLD, marked(Mark::Bold)),
            RichTextFormat::Italic => (&labels.italic, icons::ITALIC, marked(Mark::Italic)),
            RichTextFormat::Code => (&labels.code, icons::CODE, marked(Mark::Code)),
            RichTextFormat::Link => (&labels.link, icons::LINK, marked(Mark::Link)),
            RichTextFormat::BulletList => {
                (&labels.bullet_list, icons::LIST, block == Block::Bullet)
            }
            RichTextFormat::OrderedList => (
                &labels.ordered_list,
                icons::LIST_ORDERED,
                matches!(block, Block::Ordered(_)),
            ),
        };
        let mut button = self.button(label.clone(), label.clone(), icon, Some(pressed), focus);
        if let Some(shortcut) = shortcut(format) {
            button = button.shortcut(shortcut);
        }
        if format == RichTextFormat::Link {
            return self.link(button, pressed, window, cx);
        }
        button
            .on_click(self.command(move |window, cx| toggle(&state, format, window, cx)))
            .into_any_element()
    }

    /// The menu with the headings.
    fn headings(&self, block: Block, focus: ItemFocus) -> AnyElement {
        let (labels, metrics) = (self.labels, self.theme.metrics);
        let current = match block {
            Block::Heading(level) => level,
            _ => 0,
        };
        let name = |level: u8| -> SharedString {
            match level {
                0 => labels.paragraph.clone(),
                level => labels
                    .heading_level
                    .replace("{level}", &level.to_string())
                    .into(),
            }
        };
        let mut button = Button::new((self.id(), "heading"), name(current))
            .accessibility_label(format!("{}: {}", labels.heading, name(current)))
            .variant(ButtonVariant::Ghost)
            .size(Size::Sm)
            .disabled(self.disabled)
            .end_icon(Icon::new(icons::CHEVRON_THIN).size(14.));
        focus.apply(&mut button.look);
        button.look.text = Some(color(self.theme.palette.text_muted));
        button.look.hover = Some(color(self.theme.palette.surface_muted));
        button.look.padding = Some(metrics.space_2);
        button.look.weight = Some(FONT_WEIGHT_MEDIUM);
        button.look.min_width = Some(116. * metrics.density_scale);
        let items = std::iter::once(0)
            .chain(self.heading_levels.iter().copied())
            .map(|level| MenuItem::new(level.to_string(), name(level)).radio(level == current));
        let state = self.state.clone();
        DropdownMenu::new((self.id(), "headings"), button)
            .items(items)
            .on_select(move |level, window, cx| {
                let block = match level.parse() {
                    Ok(level @ 1..=6) => Block::Heading(level),
                    _ => Block::Text,
                };
                change(&state, window, cx, |document, text, selection| {
                    document.set_block(text, selection, block)
                });
                state.update(cx, |state, cx| state.focus(window, cx));
            })
            .into_any_element()
    }

    /// The button and the form of a link.
    fn link(
        &self,
        button: IconButton,
        exists: bool,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let metrics = self.theme.metrics;
        let labels = self.labels;
        let (open, invalid, field) = {
            let form = self.form.read(cx);
            (form.open, form.invalid, form.field.clone())
        };
        let (state, form) = (self.state.clone(), self.form.clone());
        let finish = {
            let (state, form) = (state.clone(), form.clone());
            move |window: &mut Window, cx: &mut App| {
                state.update(cx, |state, cx| state.focus(window, cx));
                LinkForm::close(&form, cx);
            }
        };
        let apply: ButtonHandler = Rc::new({
            let (state, form, field) = (state.clone(), form.clone(), field.clone());
            let (protocols, finish) = (self.protocols.clone(), finish.clone());
            move |window, cx| {
                let url = field.read(cx).value(cx);
                let Some(url) = complete_url(&url, &protocols) else {
                    form.update(cx, |form, cx| {
                        form.invalid = true;
                        cx.notify();
                    });
                    return;
                };
                change(&state, window, cx, |document, text, selection| {
                    document.set_link(text, selection, &url)
                });
                finish(window, cx);
            }
        });
        let remove = {
            let state = state.clone();
            move |_: &ClickEvent, window: &mut Window, cx: &mut App| {
                change(&state, window, cx, Document::remove_link);
                finish(window, cx);
            }
        };
        let error = invalid.then(|| labels.invalid_url.clone());
        let first = field.read(cx).focus_handle(cx);
        let content = div()
            .flex()
            .flex_col()
            .w(length(256.))
            .gap(length(metrics.space_3))
            .capture_action({
                let apply = apply.clone();
                move |_: &Enter, window, cx| {
                    cx.stop_propagation();
                    apply(window, cx);
                }
            })
            .child(
                TextField::new(&field)
                    .label(labels.url.clone())
                    .error(error),
            )
            .child(
                div()
                    .flex()
                    .gap(length(metrics.space_2))
                    .child(
                        Button::new((self.id(), "apply"), labels.apply.clone())
                            .size(Size::Sm)
                            .on_click(move |_, window, cx| apply(window, cx)),
                    )
                    .when(exists, |this| {
                        this.child(
                            Button::new((self.id(), "remove"), labels.remove.clone())
                                .size(Size::Sm)
                                .variant(ButtonVariant::Secondary)
                                .on_click(remove),
                        )
                    }),
            );
        let _ = window;
        Popover::new((self.id(), "link"), button)
            .first_focus(first)
            .open(open)
            .on_open_change(move |open, window, cx| {
                if open {
                    LinkForm::open(&form, &state, window, cx);
                } else {
                    LinkForm::close(&form, cx);
                }
            })
            .child(content)
            .into_any_element()
    }
}

#[cfg(test)]
mod tests;
