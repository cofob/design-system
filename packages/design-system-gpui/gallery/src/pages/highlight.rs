use cofob_design_system::{Highlight, Stack, Text, TextField, TextFieldState};
use gpui::{
    AnyView, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    Window,
};

use crate::example::{example, page, wide_example};

const TEXT: &str =
    "The relay writes its log to standard output. Set a log level to get fewer lines.";

struct HighlightPage {
    query: Entity<TextFieldState>,
}

pub fn open(window: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|cx| {
        let query = cx.new(|cx| TextFieldState::new(window, cx).default_value("log", window, cx));
        cx.observe(&query, |_, _, cx| cx.notify()).detach();
        HighlightPage { query }
    })
    .into()
}

impl Render for HighlightPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let basic = Text::new(Highlight::new(
            "Back up the database before you move the backup server.",
            "back",
        ));
        let search = Stack::new()
            .child(TextField::new(&self.query).label("Find in the text"))
            .child(Text::new(Highlight::new(TEXT, self.query.read(cx).value(cx))));
        let case_sensitive =
            Text::new(Highlight::new("IT works, and it is fast.", "IT").case_sensitive(true));

        page(window, cx)
            .child(example("Basic", basic))
            .child(wide_example("With a search field", search))
            .child(example("Case-sensitive", case_sensitive))
    }
}
