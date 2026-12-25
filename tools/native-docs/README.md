# Texts of the showroom apps

```sh
npm run docs:native
```

It writes `docs.json` into the gallery of each native package. The files are not in Git. The gallery must also build and
show its examples without the file.

| Package | File                                                               |
| ------- | ------------------------------------------------------------------ |
| Android | `packages/design-system-android/gallery/src/main/assets/docs.json` |
| Apple   | `packages/design-system-apple/Gallery/Pages/docs.json`             |
| gpui    | `packages/design-system-gpui/gallery/docs.json`                    |
| Windows | `packages/design-system-windows/gallery/Assets/docs.json`          |

## Format

`format.ts` has the types with their comments. An app needs only a JSON parser:

- A text is a list of spans. A span is plain text, code, a link to the page of a component, or a link to an address.
- A page is a list of blocks: `heading`, `paragraph`, `list`, or `code`.
- Code has its text and the positions of its colors.
- An example has the title of the example in the gallery. Put the code with the live example that has the same title. An
  example without a live one is for another system.
- `groups` has all components. Without the state `done`, a component has no examples and no API. Show its `reason`.
- `foundations` has only the names and the use of the tokens. The values come from the package.

## Texts

The texts come from `apps/showroom/src/`, the same as for the site and the llms files:

- `data/components.json`, `data/component-usage.json`, and `data/token-usage.json`
- `data/native/`: the state of the components, and the example apps in `apps.json`
- `native/setup.ts`: the installation
- `llms/native/`: `rules.md` and `accessibility.md` for all, and one more file for each language

The names, the examples, and the API come from the code of the packages.
