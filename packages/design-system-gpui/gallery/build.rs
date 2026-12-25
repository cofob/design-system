//! Puts `docs.json` into the program. Without the file, the gallery shows only the examples.

use std::{env, fs, path::Path};

fn main() {
    let file = "docs.json";
    let target = Path::new(&env::var("OUT_DIR").unwrap()).join(file);
    if Path::new(file).exists() {
        println!("cargo:rerun-if-changed={file}");
        fs::copy(file, target).unwrap();
    } else {
        // The folder changes when the file appears.
        println!("cargo:rerun-if-changed=.");
        fs::write(target, "null").unwrap();
    }
}
