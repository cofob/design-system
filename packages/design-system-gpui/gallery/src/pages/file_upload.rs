use cofob_design_system::{
    Button, FileUpload, FileUploadLabels, Form, Gap, Stack, Text, UploadFile, UploadState,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{column, example, page};

const LOGO: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/assets/logo.svg");

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let logs = window.use_keyed_state("logs", cx, |_, _| Vec::new());
    let files = logs.read(cx).clone();
    let retried = window.use_keyed_state("retried", cx, |_, _| false);
    let uploading = *retried.read(cx);

    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(FileUpload::new("attachment", "Attachment")),
        ))
        .child(example(
            "Several files with limits",
            form().child(
                FileUpload::new("photos", "Photos")
                    .accept(["image/*", ".pdf"])
                    .multiple(true)
                    .max_files(3)
                    .max_size(5_000_000)
                    .hint("Up to 3 images or PDF files, 5 MB each."),
            ),
        ))
        .child(example(
            "Controlled",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        FileUpload::new("logs", "Logs")
                            .multiple(true)
                            .files(files.clone())
                            .on_files_change(move |files, _, cx| logs.write(cx, files.to_vec())),
                    )
                    .child(Text::new(format!("Files: {}", files.len()))),
            ),
        ))
        .child(example(
            "Upload states",
            form().child(
                FileUpload::new("recordings", "Recordings")
                    .multiple(true)
                    .default_files(
                        ["interview.mp3", "notes.txt", "video.mp4"]
                            .map(|name| UploadFile::new(name, 7))
                            .into(),
                    )
                    .file_state(move |file| {
                        Some(match &*file.name() {
                            "interview.mp3" => UploadState::Progress(60.),
                            "video.mp4" if uploading => UploadState::Progress(10.),
                            "video.mp4" => UploadState::Error("The connection was lost.".into()),
                            _ => UploadState::Progress(100.),
                        })
                    })
                    .on_retry(move |_, _, cx| retried.write(cx, true)),
            ),
        ))
        .child(example(
            "Thumbnails",
            form().child(
                FileUpload::new("images", "Images")
                    .accept(["image/*"])
                    .multiple(true)
                    .thumbnails(true)
                    .default_files(UploadFile::read(LOGO).into_iter().collect()),
            ),
        ))
        .child(example(
            "Initial files",
            form().child(
                FileUpload::new("contract", "Contract")
                    .default_files(vec![UploadFile::new("contract.txt", 8)])
                    .labels(FileUploadLabels {
                        remove: "Delete",
                        ..Default::default()
                    }),
            ),
        ))
        .child(example(
            "In a form",
            form().child(
                Form::new("import-form")
                    .on_submit(|_, _| {})
                    .child(
                        FileUpload::new("data", "Data")
                            .accept([".csv"])
                            .prompt("Choose a CSV file")
                            .required(true),
                    )
                    .child(Button::new("import", "Import")),
            ),
        ))
        .child(example(
            "With an error",
            form().child(
                FileUpload::new("passport", "Passport")
                    .error(Some("Choose a scan of your passport.")),
            ),
        ))
        .child(example(
            "Disabled",
            form().child(
                FileUpload::new("backup", "Backup")
                    .hint("Uploads are off during maintenance.")
                    .disabled(true),
            ),
        ))
}
