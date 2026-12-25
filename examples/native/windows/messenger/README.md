# messenger

A messenger for Windows 11: people, groups, and channels. The other people are simulated, and all data stays on the computer. Only the animated stickers come from the network.

## Run

The commands need the .NET SDK 11 and Windows 11 24H2 or newer.

```sh
dotnet build -c Release
dotnet run -c Release --project Messenger
dotnet run -c Release --project Messenger -- --style System     # the look of Windows
dotnet test -c Release --project Messenger.Tests                # opens no window
```

`Messenger.UITests` opens windows and uses the keyboard. Run it only on a computer that nobody uses at the time, and set `CI=true`:

```sh
dotnet test -c Release --project Messenger.UITests
```

The stored pictures in `Messenger.UITests/Baselines` come from the GitHub runner. The new pictures are in the folder `CF_SHOTS`.

An app that runs without .NET on the computer:

```sh
dotnet build -c Release Messenger -p:SelfContained=true -o out
```

## Use a copy

`Messenger/Messenger.csproj` has project references to the packages in this repository. In a copy, change the paths, or use package references after the packages are in a NuGet feed.

## Files to read first

- `Messenger/MainWindow.xaml.cs`: the columns for each window size, and the shortcuts
- `Messenger/App.xaml.cs`: the start, the arguments, and the only instance
- `Messenger/Conversation/MessageView.cs`: the components for each type of content
- `Messenger/Conversation/ComposerView.xaml.cs`: drafts, answers, changes, files, and voice messages
- `Messenger.Core/Store.cs`: the state and all changes of chats and messages
- `Messenger.Core/Storage.cs`: how the computer keeps the state
- `Messenger.Core/Navigator.cs`: the open chat, the back stack, and the links
- `Messenger.Core/Simulation.cs`: the other people
- `Messenger.Core/Data/Seed.cs`: the first chats and messages

## Decisions to keep

- `Messenger.Core` has no reference to WinUI, so its tests need no window.
- The state is in one object. After a change it raises one event, and the views compare the new values with the ones that they show.
- The computer saves only the differences from the first data, not the 4000 messages of the long conversation.
- A saved file that the app cannot read stays in the folder under another name, and the window says it. Without access to the file, the app does not save.
- A window shows one column, two from 720 px, and three from 1200 px. In one column, Back goes to the list. In the others, it goes to the chat before.
- A second start shows the window of the first one, because two windows would save over each other.
- A message without a connection gets the status `Failed` and a button to send it again.
- A right click, a long touch, or the menu key opens the menu of a chat or a message.
- `cofob-messenger://chat/<chat>/<message>` opens a message inside the app. "Copy link" makes it. The address is not registered in Windows, because the app has no installer.
- The times of the first data depend on the first start. All other data is fixed.
