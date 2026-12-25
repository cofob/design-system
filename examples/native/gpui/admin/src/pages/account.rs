use cofob_design_system::{
    Align, Button, CheckboxGroup, Choice, ColorMode, Combobox, ComboboxEvent, ComboboxState,
    Density, Form, Gap, Grid, SegmentedControl, Slider, Stack, Switch, TextField, TextFieldState,
    Toast, Tone,
};
use gpui::{
    App, AppContext as _, Context, Entity, Focusable as _, IntoElement, ParentElement as _, Render,
    SharedString, Styled as _, Window, div,
};
use jiff::tz;

use super::{field_error, is_email, text_field};
use crate::{
    components::{Page, Panel, loaded, small_text},
    format,
    server::ApiError,
    store::Store,
    types::{Member, NotificationKind},
};

pub struct Account {
    /// Empty until the profile is loaded.
    profile: Option<Profile>,
    time_zone: Entity<ComboboxState>,
}

struct Profile {
    name: Entity<TextFieldState>,
    email: Entity<TextFieldState>,
    pending: bool,
    error: Option<ApiError>,
}

const COLOR_MODES: [(ColorMode, &str, &str); 3] = [
    (ColorMode::Light, "light", "Light"),
    (ColorMode::Dark, "dark", "Dark"),
    (ColorMode::System, "system", "System"),
];
const DENSITIES: [(Density, &str, &str); 3] = [
    (Density::Comfortable, "comfortable", "Comfortable"),
    (Density::Compact, "compact", "Compact"),
    (Density::Dense, "dense", "Dense"),
];

impl Account {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let format = Store::get(cx).format();
        let current = format.time_zone.iana_name().map(ToString::to_string);
        let zones = tz::db().available().map(|name| name.to_string());
        let mut zones: Vec<String> = zones
            .filter(|name| name == "UTC" || name.contains('/'))
            .collect();
        zones.sort();
        let time_zone = cx.new(|cx| {
            let zones = zones
                .iter()
                .map(|name| (name.clone(), name.replace('_', " ")));
            ComboboxState::new(window, cx)
                .options(zones)
                .default_value(current, window, cx)
        });
        cx.subscribe(&time_zone, |_, field, event, cx| {
            let name = field.read(cx).value().first().map(ToString::to_string);
            if matches!(event, ComboboxEvent::Value) && name.is_some() {
                Store::change_settings(cx, |settings| settings.time_zone = name);
            }
        })
        .detach();
        let store = Store::global(cx);
        cx.observe_in(&store, window, |this, _, window, cx| {
            this.load(window, cx);
            cx.notify();
        })
        .detach();
        let mut account = Self {
            profile: None,
            time_zone,
        };
        account.load(window, cx);
        account
    }

    /// Fills the form when the profile arrives.
    fn load(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        if self.profile.is_some() {
            return;
        }
        let member = Store::get(cx).current_member().cloned();
        self.profile = member.map(|member| Profile {
            name: text_field(member.name, window, cx),
            email: text_field(member.email, window, cx),
            pending: false,
            error: None,
        });
    }

    fn save(&mut self, cx: &mut Context<Self>) {
        let member = Store::get(cx).current_member().cloned();
        let (Some(profile), Some(member)) = (&mut self.profile, member) else {
            return;
        };
        let text = |field: &Entity<TextFieldState>| -> SharedString {
            field.read(cx).value(cx).trim().to_string().into()
        };
        let (name, email) = (text(&profile.name), text(&profile.email));
        let mut error = ApiError::new("The profile is not complete.");
        if name.is_empty() {
            error.fields.insert("name", "Enter your name.".into());
        }
        if !is_email(&email) {
            error
                .fields
                .insert("email", "Enter an address such as ines@example.com.".into());
        }
        let valid = error.fields.is_empty();
        profile.error = (!valid).then_some(error);
        cx.notify();
        if !valid || profile.pending {
            return;
        }
        profile.pending = true;
        let saved = Store::update_member(
            Member {
                name,
                email,
                ..member
            },
            cx,
        );
        cx.spawn(async move |this, cx| {
            let saved = saved.await;
            this.update(cx, |this, cx| {
                if let Some(profile) = &mut this.profile {
                    profile.pending = false;
                }
                if saved {
                    Store::toast(Toast::new("Profile saved").tone(Tone::Success), cx);
                }
                cx.notify();
            })
            .ok();
        })
        .detach();
    }

    fn profile(&self, profile: &Profile, cx: &Context<Self>) -> Form {
        let error = profile.error.as_ref();
        let (name, email) = (field_error(error, "name"), field_error(error, "email"));
        let errors = [
            (&profile.name, name.clone()),
            (&profile.email, email.clone()),
        ];
        let errors = errors
            .into_iter()
            .filter_map(|(field, error)| Some((field.focus_handle(cx), error?)));
        let this = cx.weak_entity();
        Form::new("profile")
            .errors(errors.collect::<Vec<_>>())
            .pending(profile.pending)
            .on_submit(move |_, cx| {
                this.update(cx, |this, cx| this.save(cx)).ok();
            })
            .child(
                Grid::new("profile-fields")
                    .columns(2)
                    .min_column_width(256.)
                    .gap(Gap::Md)
                    .align(Align::Start)
                    .child(
                        TextField::new(&profile.name)
                            .label("Name")
                            .error(name)
                            .required(true),
                    )
                    .child(
                        TextField::new(&profile.email)
                            .label("Email")
                            .error(email)
                            .required(true),
                    ),
            )
            .child(
                div().flex().child(
                    Button::new("save", "Save")
                        .loading(profile.pending)
                        .on_click(cx.listener(|this, _, _, cx| this.save(cx))),
                ),
            )
    }

    fn display(&self, cx: &App) -> Stack {
        let store = Store::get(cx);
        let format = store.format();
        let (mode, density) = (store.settings.color_mode, store.settings.density);
        let mode = COLOR_MODES.into_iter().find(|(value, ..)| *value == mode);
        let density = DENSITIES.into_iter().find(|(value, ..)| *value == density);
        let example = [
            format.date_time(store.clock.now()),
            format::number(1_234_567.89),
            format::bytes(1_530_000_000),
        ];
        Stack::new()
            .child(
                SegmentedControl::new("theme", "Theme")
                    .options(COLOR_MODES.map(|(_, id, label)| (id, label)))
                    .value(mode.map_or("system", |(_, id, _)| id))
                    .on_value_change(|id, _, cx| {
                        if let Some((mode, ..)) =
                            COLOR_MODES.into_iter().find(|(_, known, _)| id == known)
                        {
                            Store::change_settings(cx, |settings| settings.color_mode = mode);
                        }
                    }),
            )
            .child(
                SegmentedControl::new("density", "Density")
                    .options(DENSITIES.map(|(_, id, label)| (id, label)))
                    .value(density.map_or("compact", |(_, id, _)| id))
                    .on_value_change(|id, _, cx| {
                        if let Some((density, ..)) =
                            DENSITIES.into_iter().find(|(_, known, _)| id == known)
                        {
                            Store::change_settings(cx, |settings| settings.density = density);
                        }
                    }),
            )
            .child(Combobox::new(&self.time_zone).label("Time zone"))
            .child(small_text(example.join(", ")))
    }
}

fn behavior(store: &Store) -> Stack {
    let settings = &store.settings;
    let options = [
        ("deployments", "Deployments", "A version is live or failed"),
        ("backups", "Backups", "Backups and restores are complete"),
        ("incidents", "Incidents", "A service does not answer"),
    ];
    Stack::new()
        .child(
            CheckboxGroup::new("notifications", "Show notifications about")
                .options(options.map(|(id, label, text)| Choice::new(id, label).description(text)))
                .value(settings.notifications.iter().map(|kind| kind.name()))
                .on_value_change(|kinds, _, cx| {
                    let kinds = kinds.iter().filter_map(|kind| NotificationKind::find(kind));
                    Store::change_settings(cx, |settings| settings.notifications = kinds.collect());
                }),
        )
        .child(
            Switch::new("single-keys", "Shortcuts with single keys")
                .description("Such as G then S for the services. Press ? for the list.")
                .checked(settings.single_key_shortcuts)
                .on_checked_change(|checked, _, cx| {
                    Store::change_settings(cx, |settings| settings.single_key_shortcuts = checked);
                }),
        )
}

fn network(store: &Store) -> Stack {
    Stack::new()
        .child(
            Switch::new("failing", "All requests fail")
                .description(
                    "Each change goes back to the old value. Pages that are not loaded show an error.",
                )
                .checked(store.settings.failing)
                .on_checked_change(|checked, _, cx| {
                    Store::change_settings(cx, |settings| settings.failing = checked);
                }),
        )
        .child(
            Slider::new("delay", "Time of each request")
                .min(0.)
                .max(3000.)
                .step(100.)
                .value(store.settings.delay as f64)
                .format_value(|value| format!("{} ms", format::number(value)))
                .on_value_change(|value, _, cx| {
                    Store::change_settings(cx, |settings| settings.delay = value as u64);
                }),
        )
}

impl Render for Account {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let store = Store::get(cx);
        let profile = loaded("profile", &store.members, |_| {
            div().children(
                self.profile
                    .as_ref()
                    .map(|profile| self.profile(profile, cx)),
            )
        });
        // Two grids, because three columns would leave one panel alone.
        let pair = |id: &'static str, panels: [Panel; 2]| {
            let grid = Grid::new(id)
                .columns(2)
                .min_column_width(448.)
                .align(Align::Start);
            grid.children(panels)
        };
        let person = [
            Panel::new("Profile").child(profile),
            Panel::new("Display").child(self.display(cx)),
        ];
        let app = [
            Panel::new("Notifications and keyboard").child(behavior(store)),
            Panel::new("Simulated network")
                .description("This demo has no server. The app simulates one.")
                .child(network(store)),
        ];
        Page::new("Account").child(
            Grid::new("account")
                .columns(2)
                .min_column_width(960.)
                .align(Align::Start)
                .child(pair("person", person))
                .child(pair("app", app)),
        )
    }
}
