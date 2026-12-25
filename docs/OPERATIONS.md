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
