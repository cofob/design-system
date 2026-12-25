use std::{collections::HashMap, path::PathBuf, time::Duration};

use cofob_design_system::{Button, Dialog, FileUpload, Toast, UploadFile, UploadState};
use gpui::{
    App, AppContext as _, Context, IntoElement, ParentElement as _, Render, SharedString, Task,
    Window,
};

use crate::{
    router::{self, Router},
    store::{Workspace, files},
};

/// In bytes.
const MAX_SIZE: u64 = 20_000_000;
const STEP: Duration = Duration::from_millis(150);

struct Upload {
    state: UploadState,
    /// The upload stops when this goes away.
    _task: Task<()>,
}

/// Opens with the address `/files?upload=1`. The network is simulated, and the files become copies in the data folder.
pub struct UploadDialog {
    open: bool,
    files: Vec<UploadFile>,
    uploads: HashMap<PathBuf, Upload>,
}

fn is_open(cx: &App) -> bool {
    !router::current(cx).get("upload").is_empty()
}

fn close(cx: &mut App) {
    router::open(router::current(cx).with("upload", ""), cx);
}

impl UploadDialog {
    pub fn new(cx: &mut Context<Self>) -> Self {
        cx.observe(&Router::global(cx), |this, _, cx| {
            let open = is_open(cx);
            if open != this.open {
                this.open = open;
                this.files.clear();
                this.uploads.clear();
                cx.notify();
            }
        })
        .detach();
        Self {
            open: is_open(cx),
            files: Vec::new(),
            uploads: HashMap::new(),
        }
    }

    fn change(&mut self, files: &[UploadFile], cx: &mut Context<Self>) {
        self.files = files.to_vec();
        self.uploads
            .retain(|path, _| files.iter().any(|file| file.path == *path));
        for file in files {
            if !self.uploads.contains_key(&file.path) {
                self.start(file.path.clone(), cx);
            }
        }
        cx.notify();
    }

    /// Without a connection, an upload fails in the middle.
    fn start(&mut self, path: PathBuf, cx: &mut Context<Self>) {
        let source = path.clone();
        let task = cx.spawn(async move |this, cx| {
            for progress in [0., 20., 40., 60., 80., 99.] {
                let connected = this.update(cx, |this, cx| {
                    this.set_state(&source, UploadState::Progress(progress), cx);
                    Workspace::get(cx).connected
                });
                cx.background_executor().timer(STEP).await;
                if progress >= 40. && !connected.unwrap_or(false) {
                    let error = UploadState::Error("There is no connection.".into());
                    this.update(cx, |this, cx| this.set_state(&source, error, cx))
                        .ok();
                    return;
                }
            }
            let folder = cx.update(|cx| Workspace::get(cx).files_folder());
            let from = source.clone();
            let copy = cx.background_spawn(async move { files::copy(&folder, &from) });
            let copy = copy.await;
            this.update(cx, |this, cx| {
                let state = match copy {
                    Ok(copy) => {
                        Workspace::change(cx, |workspace, _| workspace.add_file(copy));
                        UploadState::Progress(100.)
                    }
                    Err(error) => UploadState::Error(error.to_string().into()),
                };
                this.set_state(&source, state, cx);
            })
            .ok();
        });
        let upload = Upload {
            state: UploadState::Progress(0.),
            _task: task,
        };
        self.uploads.insert(path, upload);
        cx.notify();
    }

    fn set_state(&mut self, path: &PathBuf, state: UploadState, cx: &mut Context<Self>) {
        if let Some(upload) = self.uploads.get_mut(path) {
            upload.state = state;
            cx.notify();
        }
    }

    fn done(&self) -> bool {
        !self.files.is_empty()
            && self.files.iter().all(|file| {
                let upload = self.uploads.get(&file.path);
                upload.is_some_and(|upload| {
                    matches!(upload.state, UploadState::Progress(progress) if progress >= 100.)
                })
            })
    }
}

impl Render for UploadDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let states = self.uploads.iter();
        let states: HashMap<PathBuf, UploadState> = states
            .map(|(path, upload)| (path.clone(), upload.state.clone()))
            .collect();
        let field = FileUpload::new("upload-files", "Files")
            .hint("20 MB or less for each file")
            .max_size(MAX_SIZE)
            .multiple(true)
            .thumbnails(true)
            .files(self.files.clone())
            .file_state(move |file| states.get(&file.path).cloned())
            .on_files_change(cx.listener(|this, files: &[UploadFile], _, cx| {
                this.change(files, cx);
            }))
            .on_retry(cx.listener(|this, file: &UploadFile, _, cx| {
                this.start(file.path.clone(), cx);
            }));
        let done = self.done();
        let count = self.files.len();
        let finish =
            Button::new("finish", if done { "Done" } else { "Close" }).on_click(move |_, _, cx| {
                if done {
                    let text: SharedString = if count == 1 {
                        "1 file added.".into()
                    } else {
                        format!("{count} files added.").into()
                    };
                    Workspace::toast(Toast::new(text), cx);
                }
                close(cx);
            });
        Dialog::new("upload-dialog", "Upload files")
            .open(self.open)
            .on_open_change(|open, _, cx| {
                if !open {
                    close(cx);
                }
            })
            .footer(finish)
            .child(field)
    }
}
