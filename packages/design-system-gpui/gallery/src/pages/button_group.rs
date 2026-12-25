use cofob_design_system::{Button, ButtonGroup, ButtonVariant, Icon, IconButton};
use gpui::{
    AnyView, App, AppContext as _, Context, IntoElement, ParentElement as _, Render, Window,
};

use crate::{
    example::{example, page},
    icons,
};

struct ButtonGroupPage {
    view: &'static str,
}

pub fn open(_: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|_| ButtonGroupPage { view: "List" }).into()
}

impl Render for ButtonGroupPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let secondary = |id: &'static str, label: &'static str| {
            Button::new(id, label).variant(ButtonVariant::Secondary)
        };
        let basic = ButtonGroup::new("draft", "Draft actions")
            .child(Button::new("publish", "Publish"))
            .child(secondary("save", "Save draft"));
        let attached = ButtonGroup::new("history", "History")
            .attached(true)
            .child(secondary("undo", "Undo"))
            .child(secondary("redo", "Redo"));
        let vertical = ButtonGroup::new("zoom", "Zoom")
            .vertical()
            .attached(true)
            .child(IconButton::new("in", "Zoom in").icon(Icon::new(icons::PLUS)))
            .child(IconButton::new("out", "Zoom out").icon(Icon::new(icons::MINUS)));
        let selection = ButtonGroup::new("view", "View")
            .attached(true)
            .children(["List", "Board"].map(|view| {
                let selected = self.view == view;
                Button::new(view, view)
                    .variant(if selected {
                        ButtonVariant::Primary
                    } else {
                        ButtonVariant::Secondary
                    })
                    .pressed(selected)
                    .on_click(cx.listener(move |page, _, _, cx| {
                        page.view = view;
                        cx.notify();
                    }))
            }));

        page(window, cx)
            .child(example("Basic", basic))
            .child(example("Attached", attached))
            .child(example("Vertical", vertical))
            .child(example("Selection", selection))
    }
}
