use std::time::Duration;

use cofob_design_system::{Size, Switch, Theme};
use gpui::{
    AnyView, App, AppContext as _, Context, IntoElement, ParentElement as _, Render,
    Window,
};

use crate::example::{page, column, example, row};

struct SwitchPage {
    online: bool,
    published: bool,
    saving: bool,
}

pub fn open(_: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|_| SwitchPage {
        online: true,
        published: false,
        saving: false,
    })
    .into()
}

impl SwitchPage {
    fn save(&mut self, published: bool, cx: &mut Context<Self>) {
        self.saving = true;
        cx.notify();
        cx.spawn(async move |page, cx| {
            cx.background_executor().timer(Duration::from_secs(1)).await;
            page.update(cx, |page, cx| {
                page.published = published;
                page.saving = false;
                cx.notify();
            })
        })
        .detach();
    }
}

impl Render for SwitchPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let metrics = Theme::current(window, cx).metrics;
        let view = cx.entity();
        let basic = Switch::new("notifications", "Build notifications");
        let description = Switch::new("backup", "Daily backup")
            .description("Runs at 03:00.")
            .default_checked(true);
        let error = column(0.).child(
            Switch::new("backup-error", "Daily backup")
                .error(Some("The backup did not start. Connect a disk.")),
        );
        let controlled = column(metrics.space_2)
            .child(
                Switch::new("online", "Show online status")
                    .checked(self.online)
                    .on_checked_change({
                        let view = view.clone();
                        move |online, _, cx| {
                            view.update(cx, |page, cx| {
                                page.online = online;
                                cx.notify();
                            })
                        }
                    }),
            )
            .child(if self.online {
                "Visible to your team"
            } else {
                "Hidden"
            });
        let saving = Switch::new(
            "published",
            if self.saving { "Saving" } else { "Published" },
        )
        .checked(self.published)
        .disabled(self.saving)
        .on_checked_change(move |published, _, cx| {
            view.update(cx, |page, cx| page.save(published, cx))
        });
        let sizes = row(metrics.space_6)
            .child(Switch::new("small", "Small").size(Size::Sm))
            .child(Switch::new("medium", "Medium").size(Size::Md))
            .child(Switch::new("large", "Large").size(Size::Lg));
        let disabled = row(metrics.space_6)
            .child(Switch::new("disabled-off", "Off").disabled(true))
            .child(
                Switch::new("disabled-on", "On")
                    .disabled(true)
                    .default_checked(true),
            );

        page(window, cx)
            .child(example("Basic", basic))
            .child(example(
                "Description and default value",
                description))
            .child(example("With an error", error))
            .child(example("Controlled", controlled))
            .child(example("Save on change", saving))
            .child(example("Sizes", sizes))
            .child(example("Disabled", disabled))
    }
}
