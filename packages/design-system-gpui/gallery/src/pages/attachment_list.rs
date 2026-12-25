use std::rc::Rc;

use cofob_design_system::{Attachment, AttachmentLabels, AttachmentList};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::{
    drawings::heart,
    example::{example, page},
};

fn upload(window: &mut Window, cx: &mut App) -> AttachmentList {
    // The files that are left, and whether the second one tries again.
    let state = window.use_keyed_state("upload", cx, |_, _| {
        (vec![SharedString::from("1"), "2".into()], false)
    });
    let (left, again) = state.read(cx).clone();
    let items = left.into_iter().map(move |id| {
        if id == "1" {
            Attachment::new(id, "Plan.zip").progress(40.)
        } else if again {
            Attachment::new(id, "Minutes.docx").progress(0.)
        } else {
            Attachment::new(id, "Minutes.docx").error("There is no connection.")
        }
    });
    let retry = state.clone();
    AttachmentList::new("upload-list", items)
        .label("Files to send")
        .on_remove(move |id, _, cx| {
            state.update(cx, |state, cx| {
                state.0.retain(|other| other != id);
                cx.notify();
            });
        })
        .on_retry(move |_, _, cx| {
            retry.update(cx, |state, cx| {
                state.1 = true;
                cx.notify();
            });
        })
        .labels(AttachmentLabels {
            remove: Rc::new(|name| format!("Do not send {name}").into()),
            retry: Rc::new(|name| format!("Upload {name} again").into()),
        })
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let address = "https://design.cofob.dev/components/attachment-list/";
    page(window, cx)
        .child(example(
            "Basic",
            AttachmentList::new(
                "basic",
                [
                    Attachment::new("1", "Route.pdf").size(48_200).href(address),
                    Attachment::new("2", "Heart.webp")
                        .size(2_100)
                        .thumbnail(heart())
                        .href(address),
                ],
            ),
        ))
        .child(example("Upload", upload(window, cx)))
}
