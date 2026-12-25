use std::time::Duration;

use cofob_design_system::{
    Align, Button, Card, Gap, Skeleton, SkeletonVariant, Stack, Text, length,
};
use gpui::{App, Div, IntoElement as _, ParentElement as _, Window, relative};

use crate::example::{column, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let variants = Stack::new()
        .child(
            Skeleton::new()
                .variant(SkeletonVariant::Text)
                .width(length(192.)),
        )
        .child(Skeleton::new().width(length(192.)).height(length(96.)))
        .child(
            Skeleton::new()
                .variant(SkeletonVariant::Circle)
                .width(length(48.))
                .height(length(48.)),
        );
    let card = Card::new().child(
        Stack::new()
            .gap(Gap::Sm)
            .child(
                Skeleton::new()
                    .variant(SkeletonVariant::Circle)
                    .width(length(48.))
                    .height(length(48.)),
            )
            .child(
                Skeleton::new()
                    .variant(SkeletonVariant::Text)
                    .width(relative(0.4)),
            )
            .child(
                Skeleton::new()
                    .variant(SkeletonVariant::Text)
                    .width(relative(0.8)),
            ),
    );
    let loading = window.use_keyed_state("loading", cx, |_, _| false);
    let content = if *loading.read(cx) {
        Skeleton::new()
            .variant(SkeletonVariant::Text)
            .width(length(224.))
            .into_any_element()
    } else {
        Text::new("Last sync: 2 minutes ago").into_any_element()
    };
    let refresh = Button::new("refresh", "Refresh").on_click(move |_, window, cx| {
        loading.write(cx, true);
        let loading = loading.clone();
        window
            .spawn(cx, async move |cx| {
                cx.background_executor().timer(Duration::from_secs(2)).await;
                loading.update(cx, |loading, cx| {
                    *loading = false;
                    cx.notify();
                });
            })
            .detach();
    });

    page(window, cx)
        .child(example(
            "Basic",
            Skeleton::new().width(length(256.)).height(length(64.)),
        ))
        .child(example("Variants", variants))
        .child(example("In a card", column(0.).child(card)))
        .child(example(
            "Loading content",
            Stack::new()
                .align(Align::Start)
                .child(content)
                .child(refresh),
        ))
}
