use std::time::Duration;

use cofob_design_system::{
    Align, ButtonVariant, Code, CopyButton, Gap, Inline, Size, Stack, Text, TextField,
    TextFieldState, length,
};
use gpui::{
    AnyView, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    Styled as _, Window, div,
};

use crate::example::{example, page};

const URL: &str = "https://example.com/join/k3v9";

struct CopyButtonPage {
    link: Entity<TextFieldState>,
    copied: bool,
}

pub fn open(window: &mut Window, cx: &mut App) -> AnyView {
    let link = cx.new(|cx| TextFieldState::new(window, cx).default_value(URL, window, cx));
    cx.new(|_| CopyButtonPage {
        link,
        copied: false,
    })
    .into()
}

impl Render for CopyButtonPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let variants = Inline::new()
            .gap(Gap::Sm)
            .child(
                CopyButton::new("primary", "primary")
                    .copy_label("Primary")
                    .variant(ButtonVariant::Primary),
            )
            .child(CopyButton::new("secondary", "secondary").copy_label("Secondary"))
            .child(
                CopyButton::new("ghost", "ghost")
                    .copy_label("Ghost")
                    .variant(ButtonVariant::Ghost),
            )
            .child(
                CopyButton::new("danger", "danger")
                    .copy_label("Danger")
                    .variant(ButtonVariant::Danger),
            );
        let sizes = Inline::new()
            .gap(Gap::Sm)
            .child(CopyButton::new("small", "small").copy_label("Small").size(Size::Sm))
            .child(CopyButton::new("medium", "medium").copy_label("Medium").size(Size::Md))
            .child(CopyButton::new("large", "large").copy_label("Large").size(Size::Lg));
        let icon_only = Inline::new().gap(Gap::Sm).child(Code::new("8f3c2ab")).child(
            CopyButton::new("commit", "8f3c2ab")
                .copy_label("Copy commit")
                .icon_only(true)
                .size(Size::Sm)
                .variant(ButtonVariant::Ghost),
        );
        let labels = CopyButton::new("email", "hello@example.com")
            .copy_label("Copy email")
            .copied_label("Email copied")
            .copied_message("Email address copied.");
        let field = Inline::new()
            .gap(Gap::Sm)
            .align(Align::End)
            .child(
                div()
                    .w(length(240.))
                    .child(TextField::new(&self.link).label("Invite link").read_only(true)),
            )
            .child(CopyButton::new("link", URL));
        let state = Stack::new()
            .gap(Gap::Sm)
            .align(Align::Start)
            .child(
                CopyButton::new("code", "K7QM-42PX")
                    .copy_reset_after(Duration::from_secs(5))
                    .on_copy_change(cx.processor(|page: &mut Self, copied, _, cx| {
                        page.copied = copied;
                        cx.notify();
                    })),
            )
            .child(Text::new(if self.copied {
                "State: copied"
            } else {
                "State: idle"
            }));

        page(window, cx)
            .child(example("Basic", CopyButton::new("basic", "npm install")))
            .child(example("Variants", variants))
            .child(example("Sizes", sizes))
            .child(example("Icon only", icon_only))
            .child(example("Labels and messages", labels))
            .child(example("Next to a field", field))
            .child(example("State and reset time", state))
    }
}
