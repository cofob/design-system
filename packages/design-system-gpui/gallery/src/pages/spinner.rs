use std::time::Duration;

use cofob_design_system::{Align, Button, Gap, Inline, Size, Spinner, Stack, Text};
use gpui::{
    AnyView, App, AppContext as _, Context, IntoElement, ParentElement as _, Render, Window,
    prelude::FluentBuilder as _,
};

use crate::example::{example, page};

struct SpinnerPage {
    loading: bool,
}

pub fn open(_: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|_| SpinnerPage { loading: false }).into()
}

impl SpinnerPage {
    fn load(&mut self, cx: &mut Context<Self>) {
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

impl Render for SpinnerPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let sizes = Inline::new()
            .child(Spinner::new("small").size(Size::Sm))
            .child(Spinner::new("medium").size(Size::Md))
            .child(Spinner::new("large").size(Size::Lg));
        let text = Inline::new()
            .gap(Gap::Sm)
            .child(Spinner::new("saving").size(Size::Sm).decorative(true))
            .child(Text::new("Saving"));
        let loading = Stack::new()
            .align(Align::Start)
            .child(
                Button::new("refresh", "Refresh")
                    .on_click(cx.listener(|page, _, _, cx| page.load(cx))),
            )
            .map(|this| {
                if self.loading {
                    this.child(Spinner::new("total").label("Loading the total"))
                } else {
                    this.child(Text::new("Total: 214 notes"))
                }
            });

        page(window, cx)
            .child(example("Basic", Spinner::new("basic").label("Loading comments")))
            .child(example("Sizes", sizes))
            .child(example("With visible text", text))
            .child(example("Loading content", loading))
    }
}
