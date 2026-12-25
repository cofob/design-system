use std::time::Duration;

use cofob_design_system::{
    Alert, Button, Markdown, MarkdownComponents, MarkdownFeatures, MarkdownHtml, MarkdownLabels,
    ProseSize, Size, Stack, Tone, tokenize_bash_command,
};
use gpui::{
    AnyView, App, AppContext as _, Context, ImageSource, IntoElement, ParentElement as _, Render,
    Styled as _, Task, Window, div,
};

use crate::example::{drawing, example, page, portrait, wide_example};

const SYNTAX: &str = "## Release notes

Text can be **strong**, _emphasized_, ~~removed~~, or `code`.
A bare address becomes a link: https://design.cofob.dev

1. Build the site.
2. Publish it:
   - to staging
   - to production

---

The cache lives for one day.[^cache]

> Check the preview before you publish.

[^cache]: Files with a hash in the name live for a year.";
const TABLE: &str = "| Service | Status     | Latency |
| :------ | :--------- | ------: |
| API     | Healthy    |   42 ms |
| Search  | `degraded` |  310 ms |";
const TASKS: &str = "- [x] Write the tests
- [x] Update the changelog
- [ ] Publish the packages
  - [ ] npm
  - [ ] GitHub Packages";
const CODE: &str = "~~~js\nconst theme = \"dark\";\napplyTheme(theme);\n~~~";
const TITLE: &str =
    "~~~js title=\"theme.js\" {2}\nconst theme = \"dark\";\napplyTheme(theme);\n~~~";
const FEATURES: &str = "# Not a table

| a | b |
| - | - |

~~Not removed~~ and www.example.com is not a link.

- [x] Not a task[^1]

![Smiling fox](https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp)";
const UNTRUSTED: &str = "<img src=x onerror=alert(1)> **Hello!**

[This](javascript:alert(1)) is not a link, but [this](https://example.com) is.";
const LINKS: &str = "See [Theming](wiki:Theming), the [source](https://github.com/cofob/design-system), or the [channel](irc://irc.example/design).";
const IMAGES: &str = "![Portrait](portrait \"Portrait\")\n\n![Blue rectangle](rectangle)";
const ANSWER: &str = "### Answer

The build has **two** steps:

1. Compile the packages.
2. Build the site.

~~~bash
npm run build
npm run build:site
~~~";

struct MarkdownPage {
    length: usize,
    stream: Option<Task<()>>,
}

pub fn open(_: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|_| MarkdownPage {
        length: ANSWER.len(),
        stream: None,
    })
    .into()
}

impl MarkdownPage {
    fn stream(&mut self, cx: &mut Context<Self>) {
        self.length = 0;
        self.stream = Some(cx.spawn(async move |page, cx| {
            loop {
                cx.background_executor()
                    .timer(Duration::from_millis(30))
                    .await;
                let done = page.update(cx, |page, cx| {
                    page.length = (page.length + 3).min(ANSWER.len());
                    cx.notify();
                    page.length == ANSWER.len()
                });
                if done.unwrap_or(true) {
                    return;
                }
            }
        }));
    }
}

impl Render for MarkdownPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let highlight = Markdown::new(
            "highlight",
            "~~~bash\nnpm install @cofob/design-system-markdown --save\n~~~",
        )
        .highlight(|code, language| match language {
            Some("bash") => tokenize_bash_command(code),
            _ => Vec::new(),
        });
        let components = Markdown::new(
            "components",
            "Restart the server after the update.

> The restart takes about one minute.

See the [status page](/status).",
        )
        .components(
            MarkdownComponents::new()
                .blockquote(|content, _, _| Alert::new("note").tone(Tone::Warning).child(content))
                .link(|link| link.quiet(true)),
        );
        let features = Markdown::new("features", FEATURES)
            .features(MarkdownFeatures {
                tables: false,
                task_lists: false,
                strikethrough: false,
                autolinks: false,
                footnotes: false,
                images: false,
            })
            .heading_offset(2);
        let untrusted = Markdown::new("untrusted", UNTRUSTED)
            .html(MarkdownHtml::Omit)
            .link_protocols(["https"])
            .features(MarkdownFeatures {
                images: false,
                ..MarkdownFeatures::default()
            });
        let links = Markdown::new("links", LINKS)
            .transform_link_url(|url| Some(url.replace("wiki:", "/wiki/")))
            .link_protocols(["https", "irc"]);
        let rectangle =
            drawing(r##"width="160" height="80"><rect width="160" height="80" fill="#0ea5e9"/>"##);
        let images = Markdown::new("images", IMAGES).image_source(move |name| match name {
            "portrait" => Some(ImageSource::from(portrait())),
            _ => Some(ImageSource::from(rectangle.clone())),
        });
        let streaming = Stack::new()
            .child(
                div().flex().child(
                    Button::new("stream", "Stream")
                        .size(Size::Sm)
                        .on_click(cx.listener(|page, _, _, cx| page.stream(cx))),
                ),
            )
            .child(Markdown::new("streaming", &ANSWER[..self.length]));
        let labels = Markdown::new("labels", "- [x] Fertig\n\n~~~js\nstart();\n~~~").labels(
            MarkdownLabels {
                copy: "Kopieren".into(),
                copied: "Kopiert".into(),
                task_done: "Erledigt".into(),
                task_open: "Offen".into(),
                ..MarkdownLabels::default()
            },
        );

        page(window, cx)
            .child(wide_example(
                "Basic",
                Markdown::new(
                    "basic",
                    "Install the package, then import the **styles** once.

Read the [setup guide](#setup) for `npm` and _pnpm_.",
                ),
            ))
            .child(wide_example(
                "Syntax",
                Markdown::new("syntax", SYNTAX)
                    .size(ProseSize::Default)
                    .heading_offset(1),
            ))
            .child(wide_example("Table", Markdown::new("table", TABLE)))
            .child(wide_example("Task list", Markdown::new("tasks", TASKS)))
            .child(wide_example("Code", Markdown::new("code", CODE)))
            .child(wide_example(
                "Code title and marked lines",
                Markdown::new("title", TITLE),
            ))
            .child(wide_example(
                "Code without a toolbar",
                Markdown::new("plain", "~~~js\napplyTheme(\"system\");\n~~~")
                    .copyable(false)
                    .show_language(false),
            ))
            .child(wide_example("Highlighting", highlight))
            .child(wide_example("Custom components", components))
            .child(wide_example("Without some syntax", features))
            .child(wide_example("Untrusted text", untrusted))
            .child(example(
                "Inline",
                Markdown::new(
                    "inline",
                    "Fix the **crash** in `parse()` with empty lists",
                )
                .inline(true),
            ))
            .child(wide_example(
                "Line breaks",
                Markdown::new("breaks", "Kind regards,\nAlex").breaks(true),
            ))
            .child(wide_example("Links", links))
            .child(wide_example("Images", images))
            .child(wide_example("Streaming", streaming))
            .child(wide_example("Translated labels", labels))
    }
}
