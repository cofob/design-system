use cofob_design_system::Markdown;
use gpui::{App, ElementId};

use crate::{references, router, store::Workspace};

/// A protocol of the app. An address with only a `#` is a heading of the same text.
const PAGE: &str = "page:";

/// The text of a note, with links to people, notes, tasks, and files.
pub fn rich_text(id: impl Into<ElementId>, source: &str, cx: &App) -> Markdown {
    let workspace = Workspace::get(cx);
    let source = references::link_people(source, &workspace.data.people);
    let files = workspace.data.files.clone();
    Markdown::new(id, source)
        .link_protocols(["http", "https", "mailto", "tel", "page"])
        .transform_link_url(|url| {
            Some(match references::route(url) {
                Some(_) => format!("{PAGE}{url}"),
                None => url.into(),
            })
        })
        .on_link_click(|url, _, cx| match url.strip_prefix(PAGE) {
            Some(address) => {
                if let Some(route) = references::route(address) {
                    router::open(route, cx);
                }
            }
            None if url.contains(':') => cx.open_url(url),
            None => {}
        })
        .image_source(move |url| {
            if url.starts_with("https://") {
                return Some(url.to_string().into());
            }
            let id = references::picture(url)?;
            files.iter().find(|file| file.id == id)?.picture()
        })
}
