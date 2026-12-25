//! Renders each page without a screen and compares it with a stored image.
//!
//! `UPDATE_SCREENSHOTS=1` stores the new images. Only Linux compares, because the text of each system differs.
//! Other systems write the images to `CARGO_TARGET_TMPDIR`.

#[cfg(any(target_os = "linux", target_os = "macos"))]
#[path = "screenshots/run.rs"]
mod run;

fn main() {
    #[cfg(any(target_os = "linux", target_os = "macos"))]
    run::run();
}
