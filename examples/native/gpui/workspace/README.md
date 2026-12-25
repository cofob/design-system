# workspace

Workspace for a small team that builds a weather station, for Linux, macOS, and Windows: tasks on a board, notes with an editor and versions, files with previews, and settings. The data stays on the device, and the application uses no network.

## Run

```sh
cargo run
cargo run -- "/notes?note=decisions"     # opens a note
cargo test
UPDATE_PICTURES=1 cargo test --test pictures     # writes the stored pictures again
```

The system packages are the same as for the gpui package, see its README. The stored pictures come from the container that this README names.

## Use a copy

`Cargo.toml` takes the package from this repository. In a copy, change the path, or use the version from crates.io after the package is there.

## Files to read first

- `src/main.rs`: the window and the menu bar
- `src/shell/mod.rs`: pages by address, the navigation, and the bar at the top
- `src/store/mod.rs`: the data, how it is saved, and undo
- `src/components/details.rs`: a list with its details, in a panel or in a drawer
- `src/pages/notes/`: list, text, editor, and versions
- `src/components/rich_text.rs`: links between notes, files, and people in Markdown

## Decisions to keep

- The state is one entity, and each view observes it. All changes go through `Workspace::change`, which also saves.
- The address holds the page and the selected item, so an action in the menu bar or in the search only opens an address.
- Notes are Markdown. A link to a note is `#note/parts`, a picture is `files/<id>`, a picture with an address on the web shows only its text, and the name of a person after `@` becomes a link to the tasks of the person.
- The editor saves shortly after the last change and when it closes. A change adds a version if the last change was more than five minutes ago.
- A window from 1600 pixels has the details beside the list. A smaller window opens them in a drawer.
- `src/shell/shortcuts.rs` has all shortcuts. The list in the settings uses the same names.
- `Options` has the clock, the time zone, the folder, and the use of the speaker. The tests use them for fixed data.
- If `workspace.json` is not readable, it becomes `workspace.old.json`, and the application says so. A start removes only the copies of the files that a person deleted.

The data is in `workspace.json`, and new files are copies in `files`, both in the folder of the system for application data. An upload is simulated. To see it fail, select No connection in the menu at your picture.

gpui has no web view, so a terminal recording shows as text with its colors. The messenger example has the chat, so this application has none.

The components write numbers and dates only in English, so there is no setting for the language.
