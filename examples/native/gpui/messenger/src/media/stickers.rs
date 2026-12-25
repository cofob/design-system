//! The files of the stickers. They come from the network once, and then the device has them.

use std::{
    collections::{HashMap, VecDeque},
    fs, io,
    path::{Path, PathBuf},
    time::Duration,
};

use gpui::{App, AppContext as _, Context, Entity, Global, Task};

enum File {
    Loading,
    Ready(PathBuf),
    Failed,
}

pub struct Stickers {
    /// Without a folder, the emoji of each sticker shows.
    folder: Option<PathBuf>,
    files: HashMap<String, File>,
    waiting: VecDeque<String>,
    download: Option<Task<()>>,
}

struct Shared(Entity<Stickers>);

impl Global for Shared {}

impl Stickers {
    pub fn start(folder: Option<PathBuf>, cx: &mut App) {
        let stickers = cx.new(|_| Self {
            folder: folder.map(|folder| folder.join("stickers")),
            files: HashMap::new(),
            waiting: VecDeque::new(),
            download: None,
        });
        cx.set_global(Shared(stickers));
    }

    pub fn global(cx: &App) -> Entity<Self> {
        cx.global::<Shared>().0.clone()
    }

    /// The file of an address, if the device has it. Otherwise it loads.
    pub fn file(&mut self, url: &str, cx: &mut Context<Self>) -> Option<PathBuf> {
        let path = self.folder.as_ref()?.join(url.rsplit('/').next()?);
        if !self.files.contains_key(url) {
            let file = if path.exists() {
                File::Ready(path)
            } else {
                self.waiting.push_back(url.into());
                File::Loading
            };
            self.files.insert(url.into(), file);
            self.load(cx);
        }
        match self.files.get(url)? {
            File::Ready(path) => Some(path.clone()),
            File::Loading | File::Failed => None,
        }
    }

    /// Tries the files again that did not load, for example because there was no network.
    pub fn retry(&mut self) {
        self.files.retain(|_, file| !matches!(file, File::Failed));
    }

    /// Loads one file after another.
    fn load(&mut self, cx: &mut Context<Self>) {
        if self.download.is_some() {
            return;
        }
        let (Some(folder), Some(url)) = (self.folder.clone(), self.waiting.pop_front()) else {
            return;
        };
        let task = cx.background_spawn({
            let url = url.clone();
            async move { download(&folder, &url) }
        });
        self.download = Some(cx.spawn(async move |this, cx| {
            let file = task.await.map_or(File::Failed, File::Ready);
            this.update(cx, |this, cx| {
                this.files.insert(url, file);
                let _done = this.download.take();
                this.load(cx);
                cx.notify();
            })
            .ok();
        }));
    }
}

fn download(folder: &Path, url: &str) -> io::Result<PathBuf> {
    let name = url.rsplit('/').next().ok_or(io::ErrorKind::InvalidInput)?;
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(15)))
        .build()
        .into();
    let mut response = agent.get(url).call().map_err(io::Error::other)?;
    let bytes = response.body_mut().read_to_vec();
    let bytes = bytes.map_err(io::Error::other)?;
    fs::create_dir_all(folder)?;
    // A file with its last name is complete.
    let (new, path) = (folder.join(format!("{name}.new")), folder.join(name));
    fs::write(&new, bytes)?;
    fs::rename(new, &path)?;
    Ok(path)
}
