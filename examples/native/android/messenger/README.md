# messenger

A messenger for Android phones and tablets: people, groups, and channels. The other people are simulated, and all data stays on the device. Only the animated stickers come from the network.

## Run

```sh
./gradlew installDebug             # needs a device or an emulator with Android 11 or newer
./gradlew testDebugUnitTest
./gradlew recordRoborazziDebug     # writes the stored pictures again
./gradlew lintDebug assembleRelease
```

The stored pictures come from the Linux container of the Android package, see its README.

## Use a copy

`settings.gradle.kts` takes the packages from this repository with `includeBuild`. In a copy, change the path, or delete the line after the packages are in a Maven repository.

## Files to read first

All paths are in `app/src/main/kotlin/dev/cofob/examples/messenger/`.

- `MessengerScreen.kt`: the columns for each window size
- `Navigator.kt`: the open chat, the back stack, and the links
- `store/Messenger.kt`: the state and all changes of chats and messages
- `store/Storage.kt`: how the device keeps the state
- `store/FileStore.kt`: photos, files, and voice messages
- `store/Simulation.kt`: the other people
- `conversation/MessageBody.kt`: the components for each type of content
- `data/Seed.kt`: the first chats and messages

## Decisions to keep

- The state is in one object for the whole process, not in a `ViewModel`, because the other people also write while no screen is open.
- The device saves only the differences from the first data, not the 4000 messages of the long conversation.
- A phone shows one column, a window from 720 dp two, and from 1200 dp three. The back gesture goes from the chat to the list.
- `cofob-messenger://chat/<chat>/<message>` opens a message. Notifications and "Copy link" use it.
- A message without a connection gets the status `Failed` and a button to send it again.
- A long press on a chat or a message opens its menu.
- The times of the first data depend on the first start. All other data is fixed.
