use cofob_design_system::{
    Align, Button, ButtonVariant, Card, CardPadding, Checkbox, Container, Size, Gap, Heading, Inline, Justify, Text, TextField,
    TextFieldState, TextTone, length,
};
use gpui::{
    AnyView, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    Styled as _, Window, div,
};

use crate::example::{example, page};

struct InlinePage {
    step: Entity<TextFieldState>,
}

pub fn open(window: &mut Window, cx: &mut App) -> AnyView {
    let step = cx.new(|cx| TextFieldState::new(window, cx));
    cx.new(|_| InlinePage { step }).into()
}

impl Render for InlinePage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let basic = Inline::new()
            .gap(Gap::Sm)
            .child(Button::new("save", "Save"))
            .child(Button::new("cancel", "Cancel").variant(ButtonVariant::Secondary));
        let toolbar = Container::new().child(
            Inline::new()
                .justify(Justify::Between)
                .child(Text::new("3 files selected"))
                .child(
                    Inline::new()
                        .gap(Gap::Sm)
                        .child(Button::new("move", "Move").variant(ButtonVariant::Secondary))
                        .child(Button::new("download", "Download")),
                ),
        );
        let alignment = Inline::new()
            .align(Align::Baseline)
            .child(Heading::new("Version 2.1").level(3))
            .child(Text::new("20 July 2026").tone(TextTone::Muted));
        let list = Inline::new()
            .list("work", "Work")
            .gap(Gap::Sm)
            .child(Text::new("Design"))
            .child(Text::new("Code"))
            .child(Text::new("Music"));
        let equal_height = Inline::new()
            .align(Align::Stretch)
            .gap(Gap::Xs)
            .child(Card::new().padding(CardPadding::Sm).child("Draft"))
            .child(Card::new().padding(CardPadding::Sm).child("Published\n20 July 2026"));
        let no_wrap = Inline::new()
            .gap(Gap::Sm)
            .wrap(false)
            .child(Checkbox::new(
                "weekly-summary",
                "Send a weekly summary of the changes to all project members",
            ))
            .child(
                Button::new("edit", "Edit")
                    .size(Size::Sm)
                    .variant(ButtonVariant::Secondary),
            );
        let field = Inline::new()
            .align(Align::End)
            .gap(Gap::Sm)
            .wrap(false)
            .child(
                div()
                    .w(length(200.))
                    .child(TextField::new(&self.step).label("New step")),
            )
            .child(Button::new("add", "Add").variant(ButtonVariant::Secondary));

        page(window, cx)
            .child(example("Basic", basic))
            .child(example("Toolbar", toolbar))
            .child(example("Alignment", alignment))
            .child(example("List", list))
            .child(example("Equal height", equal_height))
            .child(example("No wrap", no_wrap))
            .child(example("Field and button", field))
    }
}
