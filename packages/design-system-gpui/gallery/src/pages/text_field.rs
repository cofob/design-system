use cofob_design_system::{Button, Icon, Size, TextField, TextFieldState, Theme, color, length};
use gpui::{
    AnyView, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    Styled as _, Window, div,
};

use crate::example::{column, example};

const WALLET: &str = r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>"#;

struct TextFieldPage {
    name: Entity<TextFieldState>,
    email: Entity<TextFieldState>,
    website: Entity<TextFieldState>,
    small: Entity<TextFieldState>,
    medium: Entity<TextFieldState>,
    large: Entity<TextFieldState>,
    price: Entity<TextFieldState>,
    slug: Entity<TextFieldState>,
    code: Entity<TextFieldState>,
    code_error: bool,
    title: Entity<TextFieldState>,
    disabled: Entity<TextFieldState>,
}

pub fn open(window: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|cx| {
        let slug = field("field-notes", window, cx);
        cx.observe(&slug, |_, _, cx| cx.notify()).detach();
        TextFieldPage {
            name: field("", window, cx),
            email: field("", window, cx),
            website: field("example", window, cx),
            small: field("", window, cx),
            medium: field("", window, cx),
            large: field("", window, cx),
            price: field("", window, cx),
            slug,
            code: field("", window, cx),
            code_error: false,
            title: cx.new(|cx| TextFieldState::new(window, cx).max_length(60, cx)),
            disabled: field("Read only", window, cx),
        }
    })
    .into()
}

fn field(value: &'static str, window: &mut Window, cx: &mut App) -> Entity<TextFieldState> {
    cx.new(|cx| TextFieldState::new(window, cx).default_value(value, window, cx))
}

impl Render for TextFieldPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let one = |field: TextField| column(0.).child(field);
        let basic = one(TextField::new(&self.name).label("Name"));
        let hint = one(TextField::new(&self.email)
            .label("Email")
            .hint("We only use this for replies.")
            .required(true));
        let error = one(TextField::new(&self.website)
            .label("Website")
            .error(Some("Enter a full URL.")));
        let sizes = column(metrics.space_4)
            .child(TextField::new(&self.small).label("Small").size(Size::Sm))
            .child(TextField::new(&self.medium).label("Medium").size(Size::Md))
            .child(TextField::new(&self.large).label("Large").size(Size::Lg));
        let affixes = one(TextField::new(&self.price)
            .label("Price")
            .leading(Icon::new(WALLET))
            .trailing("EUR"));
        let controlled = column(metrics.space_2)
            .child(TextField::new(&self.slug).label("Address"))
            .child(
                div()
                    .text_color(color(theme.palette.text_muted))
                    .child(format!("example.com/{}", self.slug.read(cx).value(cx))),
            );
        let validation = column(metrics.space_4)
            .child(
                TextField::new(&self.code)
                    .label("Code")
                    .error(self.code_error.then_some("Enter the code from the email.")),
            )
            .child(
                Button::new("confirm", "Confirm")
                    .full_width(true)
                    .on_click(cx.listener(|page, _, _, cx| {
                        page.code_error = page.code.read(cx).value(cx).is_empty();
                        cx.notify();
                    })),
            );
        let counter = one(TextField::new(&self.title)
            .label("Title")
            .hint("Shown in search results.")
            .show_count(true));
        let disabled = one(TextField::new(&self.disabled)
            .label("Disabled")
            .disabled(true));

        div()
            .flex()
            .flex_col()
            .gap(length(metrics.space_8))
            .child(example("Basic", basic, window, cx))
            .child(example("Hint and required", hint, window, cx))
            .child(example("With an error", error, window, cx))
            .child(example("Sizes", sizes, window, cx))
            .child(example("Icon and unit", affixes, window, cx))
            .child(example("Controlled", controlled, window, cx))
            .child(example("Validation on submit", validation, window, cx))
            .child(example("Character counter", counter, window, cx))
            .child(example("Disabled", disabled, window, cx))
    }
}
