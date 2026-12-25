use std::sync::Arc;

use cofob_design_system::{CaptionPosition, CodeBlock, Figure};
use gpui::{
    App, Div, Image, IntoElement, ParentElement as _, Styled as _, StyledImage as _, Window, div,
    img,
};

use crate::{
    drawings::{lake, ridge},
    example::{example, page, wide_example},
};

fn photo(image: Arc<Image>) -> impl IntoElement {
    div()
        .w_full()
        .aspect_ratio(16. / 9.)
        .child(img(image).size_full().object_fit(gpui::ObjectFit::Cover))
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let code = CodeBlock::new("code", "npm start").language("bash");
    page(window, cx)
        .child(wide_example(
            "Basic",
            Figure::new("basic", photo(ridge())).caption("The ridge at sunset."),
        ))
        .child(wide_example(
            "Number and credit",
            Figure::new("credit", photo(lake()))
                .number("1")
                .caption("The lake in July.")
                .credit("Photo: Ada Lovelace"),
        ))
        .child(example(
            "Label and caption position",
            Figure::new("label", code)
                .label("Listing")
                .number("2a")
                .caption("Start the server.")
                .caption_position(CaptionPosition::Top),
        ))
}
