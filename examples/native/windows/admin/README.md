# admin

An administration app for Windows 11: services, deployments, logs, variables, backups, and members. The server is simulated in the app, and nothing comes from the network. The computer keeps only the settings of the person. All other changes end with the app.

## Run

The commands need the .NET SDK 11 and Windows 11 24H2 or newer.

```sh
dotnet build -c Release
dotnet run -c Release --project Admin
dotnet run -c Release --project Admin -- --style System     # the look of Windows
dotnet test -c Release --project Admin.Tests                # opens no window
```

`Admin.UITests` opens windows and uses the keyboard. Run it only on a computer that nobody uses at the time, and set `CI=true`:

```sh
dotnet test -c Release --project Admin.UITests
```

The new pictures are in the folder `CF_SHOTS`.

An app that runs without .NET on the computer:

```sh
dotnet build -c Release Admin -p:SelfContained=true -o out
```

## Use a copy

`Admin/Admin.csproj` has project references to the packages in this repository. In a copy, change the paths, or use package references after the packages are in a NuGet feed.

## Files to read first

- `Admin/MainWindow.xaml.cs`: the title bar, the list of the pages, and the shortcuts
- `Admin/Common/PageView.cs`: what each page has in common
- `Admin/Services/ServicesPage.xaml`: a table with a search, filters, a selection, and pages
- `Admin/Members/InviteDialog.cs`: a form in a dialog with errors of the server
- `Admin.Core/State/Store.cs`: the state and all changes
- `Admin.Core/State/Navigator.cs`: the open page, its filters, and the back stack
- `Admin.Core/Server/Server.cs`: the simulated server

## Decisions to keep

- `Admin.Core` has no reference to WinUI, so its tests need no window.
- The address of a page has its filters, its order, and its page number, so Back returns to the same rows.
- The settings of the account have a delay for each request, and an option that lets all requests fail. They show how the pages load and how they say an error.
- A saved file that the app cannot read stays in the folder under another name, and the window says it. Without access to the file, the app does not save.
- A second start shows the window of the first one, because two windows would save over each other.

## Open

- Nobody has seen the app in a window yet. The UI tests, the scan with Axe, and the pictures have not run.
- There are no stored pictures, so the picture tests save new ones and compare nothing.
