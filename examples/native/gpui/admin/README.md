# admin

Admin application for a small hosting platform, for Linux, macOS, and Windows: 48 services with deployments, logs, variables, backups, members, and an account page. The server is simulated on the device, and the application uses no network.

## Run

```sh
cargo run
cargo run -- /services/auth     # opens a page
cargo test
UPDATE_PICTURES=1 cargo test --test pictures     # writes the stored pictures again
```

The system packages are the same as for the gpui package, see its README. The stored pictures come from the container that this README names.

## Use a copy

`Cargo.toml` takes the package from this repository. In a copy, change the path, or use the version from crates.io after the package is there.

## Files to read first

- `src/main.rs`: the window and the menu bar
- `src/shell/mod.rs`: pages by address, the navigation, and the bar at the top
- `src/router.rs`: the open page with its filters, the history, and the question before unsaved changes are lost
- `src/store/resource.rs`: lists from the server, changes that show at once and go back after a failure, and undo
- `src/server/mod.rs`: the simulated server
- `src/pages/service/`: deployment with live steps, log, variables, and settings

## Decisions to keep

- The state is one entity, and each view observes it. All requests go through `Store::request`.
- A change puts back only the items that it changed, so a failure does not remove other changes.
- A reload that started before a local change has old data. `Store::load` then asks again.
- The address holds the page, the filters, and the open dialog, so an action in the menu bar or in the command palette only opens an address.
- The application uses the complete width. `Columns` puts panels beside the content in a wide window.
- `src/shell/shortcuts.rs` has all shortcuts. The dialog with the list uses the same names.
- A deployment runs on the server, so the application continues to follow it after a failed request.
- `Options` has the clock, the folder, and the settings. The tests use them for fixed data.

Changes stay in memory, and the settings stay in `settings.json` in the folder of the system for settings. If this file is not readable, it becomes `settings.old.json`, and the application says so. To see the loading and error states, open Account and change the simulated network. To use your API, replace `Store::request` and the methods of `Server`.

A service needs the variable `DATABASE_URL`. `exports` and `ocr-worker` do not have it, so their deployments fail until you add it.

The components write numbers and dates only in English, so there is no setting for the language.
