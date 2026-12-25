# messenger

A messenger for Linux, macOS, and Windows: people, groups, and channels. The other people are simulated, and all data stays on the device. Only the animated stickers come from the network.

## Run

```sh
cargo run
cargo test
UPDATE_PICTURES=1 cargo test --test pictures     # writes the stored pictures again
```

The system packages are the same as for the gpui package, see its README. On Linux, the sound also needs `libasound2-dev` for the build and `libasound2` (`libasound2t64` on Ubuntu) for the finished app. The stored pictures come from the container that the README of the package names.

## Use a copy

`Cargo.toml` takes the package from this repository. In a copy, change the path, or use the version from crates.io after the package is there.

## Files to read first

- `src/main.rs`: the window, the menu bar, the links, and the notifications
- `src/app.rs`: the columns for each width of the window, and the shortcuts
- `src/store/mod.rs`: the state of chats and messages
- `src/store/actions.rs`: all changes of the state
- `src/store/saved.rs`: how the device keeps the state
- `src/store/simulation.rs`: the other people
- `src/conversation/body.rs`: the components for each type of content
- `src/data/seed.json`: the first chats and messages

## Decisions to keep

- The state is one entity, and each view observes it. All changes go through `Messenger::change`.
- The device saves only the differences from the first data, not the 4000 messages of the long conversation.
- If `state.json` is not readable, it becomes `state.old.json`, and the application says so.
- A window shows the list or a chat below 720 px, both from 720 px, and also the information from 1200 px.
- `cofob-messenger://chat/<chat>/<message>` opens a message. Notifications and "Copy link" use it. A system knows the scheme only from an app bundle for macOS.
- The microphone opens only after a press on the button for a voice message.
- `Options::devices` turns off the sound, the microphone, and the network. The tests use it.
- A message that the simulation cannot send gets the status `Failed` and a button to send it again.
- The times of the first data depend on the first start. All other data is fixed.
