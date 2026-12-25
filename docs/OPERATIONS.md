# Releases and deployment

The public repository is hosted at `https://github.com/cofob/design-system`.

## GitHub Packages

The public packages are scoped to `@cofob`, linked to `https://github.com/cofob/design-system`, and published to `https://npm.pkg.github.com`. GitHub Packages requires authenticated npm installs even for public packages.

Add a Changeset for every public change:

```sh
npm run changeset
```

The CSS, React, Svelte, Asciinema Player, Markdown, and Editor packages are a fixed group. The build-time assets and sticker assets packages are versioned independently. On `main`, `changesets/action` maintains a version pull request. Merging that pull request builds and publishes all packages with the workflow `GITHUB_TOKEN`; no long-lived npm token is stored.

## npm

The same eight packages also publish to `https://registry.npmjs.org/` as `@cofob2/design-system-*`. The npm copies use the same versions and exports. Internal dependencies, compiled imports, types, Svelte files, and README examples use the npm scope. Source workspaces keep the GitHub scope.

The release workflow publishes to npm after GitHub Packages when no changesets remain. It uses npm 11.8.0 and GitHub Actions OIDC with `id-token: write`. Versions that already exist are skipped, so a failed run can be retried. If a package has an error, the others are still published, and then the run fails.

For first-time setup:

1. Create the `cofob2` npm organization, or use the npm account named `cofob2`. Enable two-factor authentication on the publication account.
2. Run `npm ci`, `npm run build`, and `npm run publish:npm -- --dry-run`. The last command prints the eight prepared archive paths and keeps them in a temporary directory.
3. A trusted publisher needs a package that exists. For each package that does not exist on npm, run `npm login --registry=https://registry.npmjs.org/` and publish a placeholder: a directory with a `package.json` that has the name and the version `0.0.0-placeholder`, with `npm publish --access public --tag placeholder --registry=https://registry.npmjs.org/`. npm reserves the version `0.0.0-stage`. Do not publish the release version by hand, because the workflow would skip it and not use the trusted publisher.
4. Open each package's npm settings and add a GitHub Actions trusted publisher: owner `cofob`, repository `design-system`, workflow filename `release.yml`, no environment. Enable direct `npm publish`. Do this less than two days before the release: a new trusted publisher expires without a publication.
5. Run the release workflow after the change reaches `main`. Check that all eight npm packages have the expected versions and that consumer installs need no GitHub credentials.

See [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) for the package settings. Dry runs do not check OIDC authentication. Do not store an npm publication token in the repository or workflow.

To test publication against a local registry, use `npm run publish:npm -- --registry=http://127.0.0.1:4873/`. This changes the registry in the prepared copies only. Run it twice to check that existing versions are skipped.

## Native packages

Nothing is published yet, and no workflow publishes these packages. The release workflow skips them, because their
`package.json` is private and `.changeset/config.json` has no tags for private packages.

| Package                 | Registry           | Name                                                                                                                                       |
| ----------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `design-system-android` | Maven Central      | `dev.cofob.design:core`, `markdown`, `media`, `asciinema`, `stickers`                                                                      |
| `design-system-windows` | nuget.org          | `Cofob.DesignSystem.WinUI`, `Cofob.DesignSystem.WinUI.Markdown`, `Cofob.DesignSystem.WinUI.Stickers`, `Cofob.DesignSystem.WinUI.Asciinema` |
| `design-system-gpui`    | crates.io          | `cofob-design-system`                                                                                                                      |
| `design-system-apple`   | a mirror on GitHub | `design-system-apple` with the products `CofobDesign`, `CofobMarkdown`, and `CofobAsciinema`                                               |

A published version is permanent. Maven Central and nuget.org delete nothing on request, and crates.io deletes only a new or
little used crate. nuget.org can hide a version, and crates.io can yank it.

### License

- nuget.org accepts license expressions only for licenses that the OSI or the FSF approved. For others it takes the file
  `LICENSE` in the package.
- crates.io takes `license-file` for a license that is not in the SPDX list.
- Maven Central needs a name and a URL in the POM and has no list of licenses. But its
  [terms](https://central.sonatype.org/publish/producer-terms/) call it a place for open source software, and define the free
  use as software "under open source licenses without additional use constraints". Our license has such a constraint. Ask
  Central Support before the first upload. Since October 2026, artifacts for a commercial product need a paid plan, see the
  [limits](https://central.sonatype.org/publish/maven-central-publishing-limits/).
- SwiftPM has no rule.

### First-time setup

Maven Central:

1. Sign in at [central.sonatype.com](https://central.sonatype.com). Add the namespace `dev.cofob`, which includes
   `dev.cofob.design`. Put the verification key into a TXT record of `cofob.dev`, and only then select Verify Namespace.
2. Create a [GPG key](https://central.sonatype.org/publish/requirements/gpg/) without a subkey for signatures, and send the
   public key to `keyserver.ubuntu.com` or `keys.openpgp.org`.

nuget.org:

1. Sign in with a Microsoft account that has two-factor authentication. The user name cannot be changed later.
2. Optional: ask for the [prefix](https://learn.microsoft.com/en-us/nuget/nuget-org/id-prefix-reservation) `Cofob.`, so that
   nobody else can use it.
3. For a release from a workflow, add a
   [trusted publishing](https://learn.microsoft.com/en-us/nuget/nuget-org/trusted-publishing) policy: owner `cofob`,
   repository `design-system`, the file name of the workflow, and its environment. It needs no API key.

crates.io:

1. Sign in with GitHub and confirm the email address. Create an API token. The first version needs it.
2. For later versions from a workflow, add the same data as on nuget.org in the settings of the crate, under
   [Trusted Publishing](https://crates.io/docs/trusted-publishing). Then delete the token.

Apple: SwiftPM reads `Package.swift` only from the root of a repository. Create the public repository
`cofob/design-system-apple`. If a workflow writes to it, add a
[deploy key](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys) with write access.

### Release

1. Add a changeset for the native package with `npm run changeset`, and merge the version pull request. It changes the
   version in `package.json` and in the files of the build tool, and publishes nothing. The first release is the version
   0.1.0 that is there now and needs no changeset.
2. Check out this commit of `main` without local changes. Make and test the package of the platform:

```sh
# Android, in packages/design-system-android. Use publishToMavenLocal for a test in an app.
./gradlew centralBundle -Psigning.gnupg.keyName=<key ID>

# Windows, in packages/design-system-windows. The last command tests the packages.
dotnet pack src/Cofob.DesignSystem.WinUI -c Release -o artifacts
dotnet pack src/Cofob.DesignSystem.WinUI.Markdown -c Release -o artifacts
dotnet pack src/Cofob.DesignSystem.WinUI.Stickers -c Release -o artifacts
dotnet pack src/Cofob.DesignSystem.WinUI.Asciinema -c Release -o artifacts
dotnet run --project tests/Package -c Release -p:CfPackageVersion=<version>

# gpui, in packages/design-system-gpui
cargo package -p cofob-design-system --features markdown

# Apple, with a clone of the mirror. The script replaces the files in it.
node scripts/apple-mirror.mjs ../design-system-apple
```

3. Upload it:
   - Android: select Publish Component at central.sonatype.com and upload `build/central-bundle.zip`. After the validation,
     select Publish. Until then you can drop it.
   - Windows: upload the files from `artifacts` at nuget.org.
   - gpui: remove `publish = false` in a pull request, and then run `cargo publish -p cofob-design-system`.
   - Apple: run `swift build` in the clone, commit, and push the commit with a tag such as `0.1.0`, without `v`.
4. Tag the commit in this repository, for example `@cofob/design-system-android@0.1.0`.

## Showroom

The Astro site is a static build in `apps/showroom/dist`. Cloudflare Pages is connected directly to the
GitHub repository, so Cloudflare owns production and preview builds rather than GitHub Actions.

Use these Pages build settings:

- Production branch: `main`
- Build command: `npm run build`
- Build output directory: `apps/showroom/dist`

For a one-time project setup or a manual recovery deployment, Wrangler remains available:

```sh
npx wrangler pages project create cofob-design-system --production-branch main
```

Manual production deploys use:

```sh
npm run deploy:showroom
```

`design.cofob.dev` is associated with the `cofob-design-system` Pages project. Domain association is a
one-time control-plane step; ongoing production and branch-preview deployments are triggered by the
Cloudflare Git integration.

The build also reads the galleries and the state files of the native packages. It does not build the packages.

## CDN

`https://design.cofob.dev/cdn/<package>/<version>/` serves the `css` and `asciinema-player` packages. A Pages
deployment replaces all files, so `apps/showroom/integrations/cdn.mjs` downloads every stable version from npm in each
site build and checks its integrity. The build needs access to npm and stops if a version is not available.

- Exact versions have an immutable cache. `latest`, `0`, and `0.5` are redirects.
- Cloudflare builds a release commit while the release workflow publishes it. If npm does not have the version in
  `package.json` yet, the site build uses the local files of the same commit.
- If a publication to npm fails, run the release workflow again on the same commit. Do not merge package changes before
  it succeeds, because browsers can already have the files of that version in the cache.
- Do not unpublish a version from npm. Its URLs stop working with the next deployment.
- Pages allows 20,000 files in a deployment, 100 header rules, and 100 dynamic redirects. The build stops above these
  limits. The stickers are not here, see [Sticker media](#sticker-media).

## Sticker media

The media files of the stickers package are in the R2 bucket `sticks` with the public domain `https://sticks.cfb.wtf`. The
repository and the npm package contain only the metadata and the components.

After you import packs with [`tools/telegram-import`](../tools/telegram-import/README.md), upload the new files:

```sh
npm run upload --workspace @cofob/design-system-stickers
npm run upload --workspace @cofob/design-system-stickers -- --check
```

The first command needs [rclone](https://rclone.org/) and an R2 API token with write access to the bucket. Set the token in the
environment, not in a file of the repository:

```sh
export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare
export RCLONE_CONFIG_R2_ENDPOINT=https://<account ID>.r2.cloudflarestorage.com
export RCLONE_CONFIG_R2_ACCESS_KEY_ID=… RCLONE_CONFIG_R2_SECRET_ACCESS_KEY=…
```

The second command fails if a file is not public. Run it before a release, because the
components of a released version load these files.

- File names contain a hash of the content and have an immutable cache. The other files have a cache of 5 minutes.
- `catalogs/index.json` is the list of packs, and `catalogs/<pack>.json` has all metadata and formats of one pack.
- `design-system/` has the indexes for the components, see the README of the stickers package.
- `catalogs/` has the generated catalogs with the alt texts and tags from `packages/design-system-stickers/descriptions/`. The
  package README says how to describe new items.
- `search/` has small indexes of all items. `llms.txt` describes the format of all files. Change it together with the format.
- `index.html` is a page with all packs and items. Its source is in `packages/design-system-stickers/site`. To build it without an
  upload, run `npm run build:site --workspace @cofob/design-system-stickers`, which writes to `.cache/site`.
- Do not delete files from the bucket. Older versions of the package use them.

For a new bucket, run `npx wrangler r2 bucket create sticks`, and then
`npx wrangler r2 bucket domain add sticks --domain sticks.cfb.wtf --zone-id <zone ID of cfb.wtf> --min-tls 1.2`.
