# admin

A dashboard for services, deployments, logs, backups, and members, for Android phones and tablets. The app simulates the server.

This example is not complete. The debug code compiles, but nobody has started the app yet.

## Missing

- A run on a phone and a tablet, light and dark, with both styles, the back gesture, and a keyboard
- Tests, stored pictures, and an audit of the accessibility. `src/test` does not exist, but the build file already has the libraries for it.
- `lintDebug` and `assembleRelease`
- A name for screen readers on the select of the role in the table of the members: `CfSelect` has no hidden label

## Run

```sh
./gradlew installDebug             # needs a device or an emulator with Android 11 or newer
```

## Use a copy

`settings.gradle.kts` takes the package from this repository with `includeBuild`. In a copy, change the path, or delete the line after the package is in a Maven repository.

## Files to read first

All paths are in `app/src/main/kotlin/dev/cofob/examples/admin/`.

- `shell/Shell.kt`: the navigation for each window size
- `Navigator.kt`: the pages, the back stack, and the question about unsaved changes
- `store/Store.kt`: the state, and `request`, the only function that calls the server
- `store/ServerList.kt`: lists with changes that show at once and go back after a failure
- `store/Actions.kt`: what people can do with services, deployments, backups, and members
- `server/Server.kt`: the simulated server
- `components/Page.kt`: the bar and the columns of a page
- `pages/`: the pages

## Loading and errors

On the page "Account", "Simulated network" has the time of each request and a switch that lets all requests fail. The services `exports` and `ocr-worker` have no variable `DATABASE_URL`, so their deployments fail until you add it.
