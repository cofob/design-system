use cofob_design_system::{
    AppShell, AppShellWidth, Button, ButtonVariant, Container, Gap, Heading, Stack, Theme, color,
    length,
};
use gpui::{App, Div, ParentElement as _, Styled as _, Window, div};

use crate::example::{card, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let theme = Theme::current(window, cx);
    let border = color(theme.palette.border);
    let frame = |shell| div().w_full().h(length(260.)).border_1().border_color(border).child(shell);
    let bar = |text: &'static str| div().py_2().child(Container::new().child(text));
    let basic = AppShell::new("notes")
        .header(bar("Field notes"))
        .footer(bar("Published under CC BY 4.0"))
        .child(Container::new().child(Heading::new("Latest entries").level(1)));
    let pages = Stack::new()
        .gap(Gap::Xs)
        .w(length(160.))
        .p_2()
        .child(Button::new("orders", "Orders").variant(ButtonVariant::Secondary))
        .child(Button::new("customers", "Customers").variant(ButtonVariant::Ghost));
    let sidebar = AppShell::new("shop")
        .header(bar("Shop"))
        .sidebar(pages)
        .footer(bar("© 2026 Shop"))
        .child(Container::new().child(Heading::new("Orders").level(1)));
    let wide = AppShell::new("wide")
        .width(AppShellWidth::Wide)
        .header(bar("Field notes"))
        .child(Container::new().child(Heading::new("Latest entries").level(1)));
    let full_height = AppShell::new("files")
        .full_height(true)
        .footer(div().p_2().border_t_1().border_color(border).child("1 file"))
        .child(
            Stack::new()
                .p_2()
                .child(card("notes.md"))
                .child(card("Buy a new belt for the printer."))
                .child(card("Clean the old printer."))
                .child(card("Print the photos.")),
        );

    page(window, cx)
        .child(example("Basic", frame(basic)))
        .child(example("With a sidebar", frame(sidebar)))
        .child(example("Wide page", frame(wide)))
        .child(example("Application that fills the window", frame(full_height)))
}
