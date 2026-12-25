use cofob_design_system::{
    Align, Gap, Size, Stack, Text, TextFieldState, TextTone, Theme, color, length,
};
use gpui::{
    AnyElement, AnyView, App, AppContext as _, Context, Div, Entity, FontWeight, IntoElement,
    ParentElement, Render, RenderOnce, SharedString, Styled as _, Window, div,
};

/// The examples of a page without a state.
pub type Examples = fn(&mut Window, &mut App) -> Div;

struct Stateless(Examples);

impl Render for Stateless {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        (self.0)(window, cx)
    }
}

pub fn stateless(examples: Examples, cx: &mut App) -> AnyView {
    cx.new(|_| Stateless(examples)).into()
}

/// The examples of a page.
pub fn page(window: &Window, cx: &App) -> Div {
    column(Theme::current(window, cx).metrics.space_8).w_full()
}

/// A titled example. The box has the same look as on the documentation site.
pub fn example(title: &'static str, content: impl IntoElement) -> Example {
    Example {
        title,
        content: content.into_any_element(),
    }
}

/// An example that takes the whole width of the box.
pub fn wide_example(title: &'static str, content: impl IntoElement) -> Example {
    example(title, div().w_full().child(content))
}

#[derive(IntoElement)]
pub struct Example {
    title: &'static str,
    content: AnyElement,
}

impl RenderOnce for Example {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        column(theme.metrics.space_3)
            .w_full()
            .child(
                div()
                    .font_weight(FontWeight::BOLD)
                    .text_color(color(theme.palette.text_strong))
                    .child(self.title),
            )
            .child(
                div()
                    .flex()
                    .justify_center()
                    .p(length(theme.metrics.space_6))
                    .border_1()
                    .border_color(color(theme.palette.border))
                    .rounded(length(theme.metrics.radius_lg))
                    .child(self.content),
            )
    }
}

/// The text of an input. It stays while the page is open.
pub fn text(
    id: &'static str,
    value: &'static str,
    window: &mut Window,
    cx: &mut App,
) -> Entity<TextFieldState> {
    window.use_keyed_state(id, cx, |window, cx| {
        TextFieldState::new(window, cx).default_value(value, window, cx)
    })
}

/// Children in a row.
pub fn row(gap: f32) -> Div {
    div()
        .flex()
        .flex_wrap()
        .items_center()
        .justify_center()
        .gap(length(gap))
}

/// Children in a column with the width of a form.
pub fn column(gap: f32) -> Div {
    div().flex().flex_col().w(length(320.)).gap(length(gap))
}

/// A box that shows the place of a child in a layout.
pub fn card(text: impl Into<SharedString>) -> Card {
    card_with().child(text.into())
}

pub fn card_with() -> Card {
    Card {
        small: false,
        children: Vec::new(),
    }
}

pub fn small_card(text: impl Into<SharedString>) -> Card {
    Card {
        small: true,
        ..card(text)
    }
}

#[derive(IntoElement)]
pub struct Card {
    small: bool,
    children: Vec<AnyElement>,
}

impl ParentElement for Card {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Card {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        div()
            .p(length(if self.small {
                theme.metrics.space_3
            } else {
                theme.metrics.space_5
            }))
            .border_1()
            .border_color(color(theme.palette.border))
            .rounded(length(theme.metrics.radius_xl))
            .bg(color(theme.palette.surface_raised))
            .children(self.children)
    }
}

/// A name with its value below it.
pub fn description(term: &'static str, value: impl IntoElement) -> impl IntoElement {
    Stack::new()
        .gap(Gap::None)
        .align(Align::Start)
        .child(
            Text::new(term)
                .id(term)
                .size(Size::Sm)
                .tone(TextTone::Muted),
        )
        .child(value)
}
