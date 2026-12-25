use std::{collections::HashMap, path::PathBuf};

use cofob_design_system::{
    Button, Combobox, ComboboxEvent, ComboboxState, Drawer, FileUpload, Stack, UploadFile,
    UploadState,
};
use gpui::{
    AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, SharedString, Window,
};

use super::service_options;
use crate::{
    router::{self, set_query},
    store::Store,
};

/// Opens with the address `/backups?dialog=import`. The upload is simulated, and the files stay as they are.
pub struct ImportDrawer {
    service: Entity<ComboboxState>,
    /// Number of services in the list.
    services: usize,
    files: Vec<UploadFile>,
    states: HashMap<PathBuf, UploadState>,
}

impl ImportDrawer {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let service = cx.new(|cx| ComboboxState::new(window, cx));
        cx.subscribe(&service, |_, _, event, cx| {
            if matches!(event, ComboboxEvent::Value) {
                cx.notify();
            }
        })
        .detach();
        let store = Store::global(cx);
        cx.observe_in(&store, window, |this, _, window, cx| {
            this.update_services(window, cx)
        })
        .detach();
        let mut drawer = Self {
            service,
            services: 0,
            files: Vec::new(),
            states: HashMap::new(),
        };
        drawer.update_services(window, cx);
        drawer
    }

    fn update_services(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let services = Store::get(cx).services.items();
        if services.len() != self.services {
            self.services = services.len();
            let options = service_options(services, |_| SharedString::default());
            self.service
                .update(cx, |service, cx| service.set_options(options, window, cx));
        }
    }

    fn selected(&self, cx: &Context<Self>) -> Option<SharedString> {
        self.service.read(cx).value().first().cloned()
    }

    fn upload(&mut self, file: &UploadFile, cx: &mut Context<Self>) {
        let Some(service) = self.selected(cx) else {
            return;
        };
        let path = file.path.clone();
        self.states.insert(path.clone(), UploadState::Progress(0.));
        cx.notify();
        let (this, done) = (cx.weak_entity(), path.clone());
        let uploaded = Store::import_backup(service, file.size, cx, move |progress, cx| {
            this.update(cx, |this, cx| {
                this.states
                    .insert(path.clone(), UploadState::Progress(progress as f32));
                cx.notify();
            })
            .ok();
        });
        cx.spawn(async move |this, cx| {
            if let Err(error) = uploaded.await {
                this.update(cx, |this, cx| {
                    this.states.insert(done, UploadState::Error(error.message));
                    cx.notify();
                })
                .ok();
            }
        })
        .detach();
    }

    fn is_uploaded(&self, file: &UploadFile) -> bool {
        let state = self.states.get(&file.path);
        matches!(state, Some(UploadState::Progress(progress)) if *progress >= 100.)
    }

    fn close(&mut self, cx: &mut Context<Self>) {
        // Failed files stay, so that the person can try again later.
        let files = std::mem::take(&mut self.files).into_iter();
        self.files = files.filter(|file| !self.is_uploaded(file)).collect();
        let files = &self.files;
        self.states
            .retain(|path, _| files.iter().any(|file| file.path == *path));
        set_query(&[("dialog", "")], cx);
        cx.notify();
    }
}

impl Render for ImportDrawer {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let is_waiting = |file: &&UploadFile| !self.states.contains_key(&file.path);
        let waiting: Vec<UploadFile> = self.files.iter().filter(is_waiting).cloned().collect();
        let uploading = self
            .states
            .values()
            .any(|state| matches!(state, UploadState::Progress(progress) if *progress < 100.));
        let locked = self
            .files
            .iter()
            .any(|file| self.states.contains_key(&file.path));
        let states = self.states.clone();
        let (this, retry) = (cx.weak_entity(), cx.weak_entity());
        let upload = Button::new("upload", "Upload")
            .disabled(self.selected(cx).is_none() || waiting.is_empty())
            .loading(uploading)
            .on_click(cx.listener(move |this, _, _, cx| {
                for file in &waiting {
                    this.upload(file, cx);
                }
            }));
        let files = FileUpload::new("files", "Files")
            .multiple(true)
            .max_files(5)
            .max_size(2_000_000_000)
            .accept([".zst", ".zip", ".sql"])
            .hint("Up to 5 files with the ending zst, zip, or sql. 2 GB each.")
            .files(self.files.clone())
            .on_files_change(cx.listener(|this, files: &[UploadFile], _, cx| {
                this.files = files.to_vec();
                cx.notify();
            }))
            .file_state(move |file| states.get(&file.path).cloned())
            .on_retry(move |file, _, cx| {
                retry.update(cx, |this, cx| this.upload(file, cx)).ok();
            });
        Drawer::new("import", "Import backup")
            .open(router::current(cx).get("dialog") == "import")
            .on_open_change(move |open, _, cx| {
                if !open {
                    this.update(cx, Self::close).ok();
                }
            })
            .child(
                Stack::new()
                    .child(
                        Combobox::new(&self.service)
                            .label("Service")
                            .required(true)
                            .disabled(locked),
                    )
                    .child(files)
                    .child(upload),
            )
    }
}
