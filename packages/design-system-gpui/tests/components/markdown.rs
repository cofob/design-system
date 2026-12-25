use std::{cell::RefCell, rc::Rc, sync::Arc};

use cofob_design_system::{Markdown, MarkdownHtml};
use gpui::{Image, ImageFormat, ImageSource, IntoElement as _, TestAppContext};

fn picture() -> ImageSource {
    let svg = r#"<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>"#;
    Arc::new(Image::from_bytes(ImageFormat::Svg, svg.as_bytes().to_vec())).into()
}

use crate::common::{labels, nodes, press, settle, show};

#[gpui_kit::test]
fn markdown_gives_the_structure_of_the_text(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Markdown::new(
            "text",
            "# Notes\n\n- [x] Tests\n- [ ] Release\n\n> Check it.\n\n| Service | Latency |\n| --- | ---: |\n| API | 42 ms |\n\n```js\nstart();\n```\n\n![A fox](https://example.com/fox.webp)",
        )
        .heading_offset(1)
        .image_source(|_| Some(picture()))
        .into_any_element()
    });
    settle(&mut cx);
    assert_eq!(nodes(&mut cx, "Heading")[0]["level"], 2);
    assert_eq!(
        labels(&mut cx, "Image"),
        ["A fox", "Completed", "Not completed"]
    );
    assert_eq!(nodes(&mut cx, "Blockquote").len(), 1);
    assert_eq!(nodes(&mut cx, "Table").len(), 1);
    assert!(
        nodes(&mut cx, "Group")
            .iter()
            .any(|node| node["value"] == "start();")
    );
    assert_eq!(nodes(&mut cx, "Button").len(), 1);
}

#[gpui_kit::test]
fn markdown_opens_only_links_with_an_allowed_protocol(cx: &mut TestAppContext) {
    let opened: Rc<RefCell<Vec<String>>> = Rc::default();
    let mut cx = show(cx, {
        let opened = opened.clone();
        move |_, _| {
            let opened = opened.clone();
            Markdown::new(
                "text",
                "[Bad](javascript:alert) [file](file:///etc) and [good](https://example.com/a) <b>x</b>",
            )
            .html(MarkdownHtml::Omit)
            .on_link_click(move |url, _, _| opened.borrow_mut().push(url.to_string()))
            .into_any_element()
        }
    });
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "Link"), ["good (opens in the browser)"]);
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(*opened.borrow(), ["https://example.com/a"]);
}

/// A half of a document must not stop the program, because answers arrive in parts.
#[gpui_kit::test]
fn markdown_draws_every_part_of_a_text_that_arrives(cx: &mut TestAppContext) {
    const TEXT: &str = "## Ответ\n\n1. **Два** шага\n   - `код`\n\n~~~bash\nnpm ci\n~~~\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n[ссылка](https://example.com)[^1]\n\n[^1]: Конец";
    let length = Rc::new(std::cell::Cell::new(0));
    let mut cx = show(cx, {
        let length = length.clone();
        move |_, _| Markdown::new("text", &TEXT[..length.get()]).into_any_element()
    });
    for (index, _) in TEXT.char_indices() {
        length.set(index);
        crate::common::act(&mut cx, |_, _| {});
    }
    length.set(TEXT.len());
    settle(&mut cx);
    assert_eq!(nodes(&mut cx, "Heading")[0]["label"], "Ответ");
}
