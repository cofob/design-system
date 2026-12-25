use std::time::Duration;

use cofob_design_system::{
    Button, ButtonVariant, Icon, Size, TextField, TextFieldState, Theme, length,
};
use gpui::{
    AnyView, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    Styled as _, Window, div,
};

use crate::example::{column, example, row};

const SAVE: &str = r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2"><path d="M5 3h11l5 5v13H3V3h2M7 3v5h8M7 21v-8h10v8"/></svg>"#;
const ARROW_RIGHT: &str = r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>"#;
const STAR: &str = r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="black"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1z"/></svg>"#;

struct ButtonPage {
    loading: bool,
    email: Entity<TextFieldState>,
}

pub fn open(window: &mut Window, cx: &mut App) -> AnyView {
    let email = cx.new(|cx| TextFieldState::new(window, cx));
    cx.new(|_| ButtonPage {
        loading: true,
        email,
    })
    .into()
}

impl ButtonPage {
    fn publish(&mut self, cx: &mut Context<Self>) {
        self.loading = true;
        cx.notify();
        cx.spawn(async move |page, cx| {
            cx.background_executor().timer(Duration::from_secs(2)).await;
            page.update(cx, |page, cx| {
                page.loading = false;
                cx.notify();
            })
        })
        .detach();
    }
}

impl Render for ButtonPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let metrics = Theme::current(window, cx).metrics;
        let basic = Button::new("basic", "Save changes");
        let variants = row(metrics.space_2)
            .child(Button::new("publish", "Publish"))
            .child(Button::new("preview", "Preview").variant(ButtonVariant::Secondary))
            .child(Button::new("cancel", "Cancel").variant(ButtonVariant::Ghost))
            .child(Button::new("delete", "Delete").variant(ButtonVariant::Danger));
        let sizes = row(metrics.space_2)
            .child(Button::new("small", "Small").size(Size::Sm))
            .child(Button::new("medium", "Medium").size(Size::Md))
            .child(Button::new("large", "Large").size(Size::Lg));
        let icons = row(metrics.space_2)
            .child(Button::new("save", "Save").start_icon(Icon::new(SAVE)))
            .child(
                Button::new("next", "Next")
                    .variant(ButtonVariant::Secondary)
                    .end_icon(Icon::new(ARROW_RIGHT)),
            )
            .child(
                Button::new("star", "Star")
                    .variant(ButtonVariant::Secondary)
                    .accessibility_label("Star, 12")
                    .start_icon(Icon::new(STAR))
                    .end_icon("12"),
            );
        let link = row(metrics.space_2)
            .child(Button::new("prices", "Prices").href("https://cofob.dev"))
            .child(
                Button::new("archive", "Archive")
                    .variant(ButtonVariant::Secondary)
                    .href("https://cofob.dev")
                    .disabled(true),
            );
        let loading = Button::new("loading", "Publish")
            .loading(self.loading)
            .on_click(cx.listener(|page, _, _, cx| page.publish(cx)));
        let form = column(metrics.space_4)
            .child(TextField::new(&self.email).label("Email").required(true))
            .child(Button::new("subscribe", "Subscribe").full_width(true));

        div()
            .flex()
            .flex_col()
            .gap(length(metrics.space_8))
            .child(example("Basic", basic, window, cx))
            .child(example("Variants", variants, window, cx))
            .child(example("Sizes", sizes, window, cx))
            .child(example("Icons", icons, window, cx))
            .child(example("Link", link, window, cx))
            .child(example("Loading", loading, window, cx))
            .child(example("In a form", form, window, cx))
    }
}
