use std::time::Duration;

use cofob_design_system::{CodeBlock, CodeFile, TabItem, Tabs};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{page, wide_example};

const SCRIPT: &str =
    "import { initDesignSystem } from \"@cofob/design-system-css\";\n\ninitDesignSystem();";
const CONFIG: &str = "server:\n  port: 8080\n  host: 127.0.0.1\nlog:\n  level: info";

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let files = CodeBlock::files(
        "files",
        [
            CodeFile::new("relay.yaml", "server:\n  port: 8080").highlight_lines([2]),
            CodeFile::new(
                "compose.yaml",
                "services:\n  relay:\n    ports: [\"8080:8080\"]",
            ),
        ],
    );
    let labels = CodeBlock::new("labels", "export API_URL=https://api.example.com")
        .language("bash")
        .copy_label("Copy variable")
        .copied_label("Variable copied")
        .copy_reset_after(Duration::from_secs(4));
    let install = |name: &'static str| {
        CodeBlock::new(name, format!("npm install @cofob/design-system-{name}"))
    };
    let tabs = Tabs::new(
        "tabs",
        "Framework",
        [
            TabItem::new("react", "React").child(install("react")),
            TabItem::new("svelte", "Svelte").child(install("svelte")),
        ],
    );

    page(window, cx)
        .child(wide_example(
            "Basic",
            CodeBlock::new("basic", "npm install @cofob/design-system-css"),
        ))
        .child(wide_example(
            "Language",
            CodeBlock::new("language", SCRIPT).language("typescript"),
        ))
        .child(wide_example(
            "Title",
            CodeBlock::new("title", SCRIPT)
                .language("typescript")
                .title("src/main.ts"),
        ))
        .child(wide_example(
            "Hidden language",
            CodeBlock::new("hidden", "@import \"@cofob/design-system-css\";")
                .language("css")
                .show_language(false),
        ))
        .child(wide_example(
            "Line numbers",
            CodeBlock::new("numbers", CONFIG)
                .language("yaml")
                .line_numbers(true),
        ))
        .child(wide_example(
            "Highlighted lines",
            CodeBlock::new("lines", CONFIG)
                .language("yaml")
                .highlight_lines([2, 5]),
        ))
        .child(wide_example("Files", files))
        .child(wide_example(
            "Without a copy button",
            CodeBlock::new("no-copy", "{ \"status\": \"ok\" }")
                .language("json")
                .copyable(false),
        ))
        .child(wide_example("Copy button labels", labels))
        .child(wide_example("In tabs", tabs))
}
