//! Compares the window with stored pictures, without a screen.
//!
//! `UPDATE_PICTURES=1` stores new ones. Only Linux compares, because the text of each system differs. Other systems
//! write the pictures to `CARGO_TARGET_TMPDIR`.

#[cfg(any(target_os = "linux", target_os = "macos"))]
#[path = "pictures/run.rs"]
mod run;

fn main() {
    #[cfg(any(target_os = "linux", target_os = "macos"))]
    run::run();
}
