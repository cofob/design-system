use std::time::Duration;

use cofob_design_system::{TerminalCodeBlock, TerminalEntry};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{page, wide_example};

const TESTS: &str = "\u{1b}[32m✓\u{1b}[0m 212 passed\n\
    \u{1b}[1;31m✗ 2 failed\u{1b}[0m\n\
    \u{1b}]8;;https://example.com/report\u{7}Open the report\u{1b}]8;;\u{7}";

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let entry = |command: &'static str, output: &'static str| {
        TerminalEntry::new(command).output(output)
    };
    let commands = [
        TerminalEntry::new("git switch main"),
        entry("git pull", "Already up to date."),
        entry("npm run build -- --mode \"production\"", "42 pages built"),
    ];
    let labels = [entry("df -h /", "/dev/sda1  40G  12G  26G  32% /")];

    page(window, cx)
        .child(wide_example(
            "Basic",
            TerminalCodeBlock::new("basic", [entry("npm ci", "added 214 packages in 6s")]),
        ))
        .child(wide_example(
            "Several commands",
            TerminalCodeBlock::new("commands", commands).label("Build the site"),
        ))
        .child(wide_example(
            "Colors and links",
            TerminalCodeBlock::new("colors", [entry("npm test", TESTS)]).label("Test results"),
        ))
        .child(wide_example(
            "Prompt",
            TerminalCodeBlock::new("prompt", [entry("node --version", "v24.11.0")])
                .label("PowerShell")
                .prompt("PS>"),
        ))
        .child(wide_example(
            "Without a copy button",
            TerminalCodeBlock::new("no-copy", [entry("npm run build", "42 pages built")])
                .label("Build log")
                .copyable(false),
        ))
        .child(wide_example(
            "Labels",
            TerminalCodeBlock::new("labels", labels)
                .label("Free disk space")
                .output_label("Disk space")
                .copy_label("Copy")
                .copied_label("Done")
                .copy_reset_after(Duration::from_secs(4)),
        ))
}
