use std::sync::Arc;

use cofob_design_system::{CaptionPosition, CodeBlock, Figure};
use gpui::{
    App, Div, Image, IntoElement, ParentElement as _, Styled as _, StyledImage as _, Window, div,
    img,
};

use crate::example::{drawing, example, page, wide_example};

fn photo(image: Arc<Image>) -> impl IntoElement {
    div()
        .w_full()
        .aspect_ratio(16. / 9.)
        .child(img(image).size_full().object_fit(gpui::ObjectFit::Cover))
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let ridge = drawing(
        r##"viewBox="0 0 16 9" width="1280" height="720"><path fill="#fdba74" d="M0 0h16v9H0"/><path fill="#475569" d="m0 9 7-7 9 7"/>"##,
    );
    let lake = drawing(
        r##"viewBox="0 0 16 9" width="1280" height="720"><path fill="#7dd3fc" d="M0 0h16v9H0"/><path fill="#166534" d="m0 9 5-5 4 3 3-3 4 5"/>"##,
    );
    let code = CodeBlock::new("code", "npm start").language("bash");
    page(window, cx)
        .child(wide_example(
            "Basic",
            Figure::new("basic", photo(ridge)).caption("The ridge at sunset."),
        ))
        .child(wide_example(
            "Number and credit",
            Figure::new("credit", photo(lake))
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
