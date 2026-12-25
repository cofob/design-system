use std::time::Duration;

use cofob_design_system::{Code, CodeCopyMode, DescriptionItem, DescriptionList, Stack, Text, TextTone};
use gpui::{
    AnyView, App, AppContext as _, Context, IntoElement, ParentElement as _, Render, Window,
};

use crate::example::{example, page, wide_example};

struct CodePage {
    copied: usize,
}

pub fn open(_: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|_| CodePage { copied: 0 }).into()
}

impl Render for CodePage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let basic = Text::new("Run ")
            .child(Code::new("npm ci"))
            .child(" before the build.");
        let click = Text::new("Run ")
            .child(Code::new("npm ci").copyable("click", CodeCopyMode::Click))
            .child(" before the build.");
        let button = Text::new("Run ")
            .child(Code::new("npm run build").copyable("button", CodeCopyMode::Button))
            .child(" before the build.");
        let hover = DescriptionList::new("server")
            .item(DescriptionItem::new(
                "Address",
                Code::new("relay-01.example.com").copyable("address", CodeCopyMode::Hover),
            ))
            .item(DescriptionItem::new(
                "Fingerprint",
                Code::new("SHA256:9f2b6c1d04e7a35c8b1f")
                    .copyable("fingerprint", CodeCopyMode::Hover),
            ));
        let value = Text::new("The change is in commit ")
            .child(
                Code::new("4f1c2ab")
                    .copyable("commit", CodeCopyMode::Button)
                    .copy_value("4f1c2ab9d07e35c8b1f6a2d4e90c7b8135fa6e02"),
            )
            .child(".");
        let labels = Stack::new()
            .child(
                Text::new("Use the image ")
                    .child(
                        Code::new("relay:2.4.0")
                            .copyable("image", CodeCopyMode::Button)
                            .copy_label("Copy the image name")
                            .copied_label("Image name copied")
                            .copy_reset_after(Duration::from_secs(4))
                            .on_copy_change(cx.processor(|page: &mut Self, copied, _, cx| {
                                if copied {
                                    page.copied += 1;
                                    cx.notify();
                                }
                            })),
                    )
                    .child("."),
            )
            .child(Text::new(format!("Copied: {}", self.copied)).tone(TextTone::Muted));
        let list = DescriptionList::new("deployment")
            .item(DescriptionItem::new("Branch", Code::new("main")))
            .item(DescriptionItem::new(
                "Image",
                Code::new("registry.example.com/relay@sha256:9f2b6c1d04e7a35c8b1f"),
            ));

        page(window, cx)
            .child(example("Basic", basic))
            .child(example("Copy with a click", click))
            .child(example("Copy button", button))
            .child(wide_example("Copy button on hover", hover))
            .child(example("Other text to copy", value))
            .child(example("Copy labels", labels))
            .child(wide_example("In a list", list))
    }
}
