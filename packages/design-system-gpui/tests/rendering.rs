//! Checks pixels and text sizes that need the real renderer and the real fonts.

#[cfg(any(target_os = "linux", target_os = "macos"))]
#[path = "rendering/run.rs"]
mod run;

fn main() {
    #[cfg(any(target_os = "linux", target_os = "macos"))]
    run::run();
}
