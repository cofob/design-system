# Examples

Projects that use the design system. Copy one to start a real project. Try them at [design.cofob.dev/examples](https://design.cofob.dev/examples/).

| Example                                  | What it shows                                                                   | Stack                                | Run            |
| ---------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------ | -------------- |
| [scene-editor](scene-editor)             | 3D scene editor with a dense interface: panels, tree, timeline, and commands    | React, Vite, WebGL                   | `npm run dev`  |
| [messenger](messenger)                   | Messenger: chats, groups, channels, media, voice messages, polls, and search    | React, Vite                          | `npm run dev`  |
| [react-admin](react-admin)               | Admin application: tables, charts, filters, logs, dialogs, uploads, and density | React, Vite                          | `npm run dev`  |
| [workspace](workspace)                   | Team workspace: chat, notes with an editor, files, and a task board             | SvelteKit, adapter-static            | `npm run dev`  |
| [keyboard](keyboard)                     | Landing page of a product: a 3D model, a configurator, and an order             | React, Vite, WebGL                   | `npm run dev`  |
| [observatory](observatory)               | Landing page of a place: a sky map, a calendar, and a booking                   | SvelteKit, canvas                    | `npm run dev`  |
| [sveltekit-settings](sveltekit-settings) | Account settings that also work without JavaScript                              | SvelteKit form actions, adapter-node | `npm run dev`  |
| [static-status](static-status)           | Status site without a framework or a bundler                                    | HTML, ES modules, import map         | see its README |
| [astro-docs](astro-docs)                 | Documentation site with React and Svelte islands and a search                   | Astro, Markdown                      | `npm run dev`  |
| [cofob-dev](cofob-dev)                   | Personal site and blog, prerendered to static files                             | SvelteKit, mdsvex, adapter-static    | `npm run dev`  |

## Run an example in this repository

```sh
npm ci
npm run build
cd examples/react-admin
npm run dev
```

## Copy an example

The examples use the `@cofob` packages of this repository. In your project, use the same packages from npm. Their scope is `@cofob2`, and they need no token.

```sh
cp -r examples/react-admin ~/my-project
cd ~/my-project
rm -rf node_modules dist build .svelte-kit .astro
grep -rl '@cofob/' . | xargs perl -pi -e 's#\@cofob/#\@cofob2/#g'
npm install
npm run build
```

Then change `name` in `package.json`.

To keep the `@cofob` scope, install from GitHub Packages. It needs a token with `read:packages` in `.npmrc`:

```ini
@cofob:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}
```

The examples use the [cofob.dev License](../LICENSE).

## Examples in the showroom

The showroom shows each example at `/examples/<name>/`. `npm run build:example-site` builds the examples for these paths in `dist/examples`. The showroom build runs it. Before `npm run dev`, run it yourself. The server code of `sveltekit-settings` runs in the browser there.

A SvelteKit example takes the path of the site from `BASE_PATH`. For Vite and Astro, use `--base`.

## Tests

```sh
npm run build
npm run test:examples
```

The tests in `tests/examples` use the built files. They check the main task of each example, the keyboard, axe in both themes, and the page width on a phone.
