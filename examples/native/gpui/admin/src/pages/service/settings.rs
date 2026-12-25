use cofob_design_system::{
    Align, Button, Fieldset, Form, Gap, Grid, Inline, Justify, NumberField, Select, Switch, Text,
    TextField, TextFieldState, Textarea, TextareaState, Toast, Tone,
};
use gpui::{
    AppContext as _, Context, Entity, FocusHandle, IntoElement, ParentElement as _, Render,
    SharedString, Styled as _, Window, div,
};

use super::delete::DeleteDialog;
use crate::{
    components::Panel,
    format,
    pages::{field_error, form_failure, text_field},
    server::ApiError,
    store::Store,
    types::{Id, MEMORY_SIZES, Service, ServiceSettings},
};

pub struct SettingsForm {
    service: Id,
    description: Entity<TextareaState>,
    branch: Entity<TextFieldState>,
    health_path: Entity<TextFieldState>,
    instances: Option<f64>,
    instances_focus: FocusHandle,
    memory: SharedString,
    auto_deploy: bool,
    pending: bool,
    error: Option<ApiError>,
    delete: Entity<DeleteDialog>,
}

impl SettingsForm {
    pub fn new(service: &Service, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let settings = service.settings.clone();
        let description = cx.new(|cx| {
            let state = TextareaState::new(window, cx).max_length(120, cx);
            state.default_value(settings.description, window, cx)
        });
        Self {
            service: service.id.clone(),
            description,
            branch: text_field(settings.branch, window, cx),
            health_path: text_field(settings.health_path, window, cx),
            instances: Some(settings.instances.into()),
            instances_focus: cx.focus_handle(),
            memory: settings.memory.to_string().into(),
            auto_deploy: settings.auto_deploy,
            pending: false,
            error: None,
            delete: cx.new(|cx| DeleteDialog::new(service.id.clone(), window, cx)),
        }
    }

    fn submit(&mut self, cx: &mut Context<Self>) {
        if self.pending {
            return;
        }
        let trim = |text: SharedString| -> SharedString { text.trim().to_string().into() };
        let settings = ServiceSettings {
            description: trim(self.description.read(cx).value(cx)),
            branch: trim(self.branch.read(cx).value(cx)),
            health_path: trim(self.health_path.read(cx).value(cx)),
            instances: self.instances.map_or(1, |instances| instances as u32),
            memory: self.memory.parse().unwrap_or(MEMORY_SIZES[0]),
            auto_deploy: self.auto_deploy,
        };
        self.pending = true;
        cx.notify();
        let saved = Store::save_settings_of(self.service.clone(), settings, cx);
        cx.spawn(async move |this, cx| {
            let result = saved.await;
            this.update(cx, |this, cx| {
                this.pending = false;
                this.error = result.err();
                if this.error.is_none() {
                    Store::toast(Toast::new("Settings saved").tone(Tone::Success), cx);
                }
                cx.notify();
            })
            .ok();
        })
        .detach();
    }

    fn size(&self, cx: &Context<Self>) -> Fieldset {
        let this = cx.weak_entity();
        let instances = NumberField::new("instances")
            .label("Instances")
            .value(self.instances)
            .min(1.)
            .max(40.)
            .error(field_error(self.error.as_ref(), "instances"))
            .focus_handle(&self.instances_focus)
            .on_value_change(move |instances, _, cx| {
                this.update(cx, |this, cx| {
                    this.instances = instances;
                    cx.notify();
                })
                .ok();
            });
        let memory = Select::new("memory")
            .label("Memory of each instance")
            .options(MEMORY_SIZES.map(|size| (size.to_string(), format::memory(size))))
            .value(self.memory.clone())
            .on_value_change(cx.listener(|this, memory: &SharedString, _, cx| {
                this.memory = memory.clone();
                cx.notify();
            }));
        Fieldset::new("size", "Size").child(pair("size-fields").child(instances).child(memory))
    }
}

fn pair(id: &'static str) -> Grid {
    Grid::new(id)
        .columns(2)
        .min_column_width(256.)
        .gap(Gap::Md)
        .align(Align::Start)
}

impl Render for SettingsForm {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let this = cx.weak_entity();
        let submit = cx.weak_entity();
        let error = field_error(self.error.as_ref(), "instances");
        let form = Form::new("settings-form")
            .errors(error.map(|error| (self.instances_focus.clone(), error)))
            .summary("The settings were not saved")
            .pending(self.pending)
            .on_submit(move |_, cx| {
                submit.update(cx, |this, cx| this.submit(cx)).ok();
            })
            .children(form_failure(
                "The settings were not saved",
                self.error.as_ref(),
            ))
            .child(
                Textarea::new(&self.description)
                    .label("Description")
                    .show_count(true)
                    .rows(2)
                    .autosize(true),
            )
            .child(
                pair("source")
                    .child(TextField::new(&self.branch).label("Branch"))
                    .child(
                        TextField::new(&self.health_path)
                            .label("Health check path")
                            .hint("Without a path, the check only looks for the process."),
                    ),
            )
            .child(self.size(cx))
            .child(
                Switch::new("auto-deploy", "Deploy each new commit")
                    .checked(self.auto_deploy)
                    .on_checked_change(move |checked, _, cx| {
                        this.update(cx, |this, cx| {
                            this.auto_deploy = checked;
                            cx.notify();
                        })
                        .ok();
                    }),
            )
            .child(
                div().flex().child(
                    Button::new("save", "Save")
                        .loading(self.pending)
                        .on_click(cx.listener(|this, _, _, cx| this.submit(cx))),
                ),
            );
        let text = format!(
            "Deletes {}, its variables, and all its backups. You cannot undo this action.",
            self.service
        );
        let delete = Inline::new()
            .justify(Justify::Between)
            .child(div().flex_1().min_w_64().child(Text::new(text)))
            .child(self.delete.clone());
        Grid::new("settings")
            .min_column_width(640.)
            .align(Align::Start)
            .child(Panel::new("Settings").child(form))
            .child(Panel::new("Delete the service").child(delete))
    }
}
