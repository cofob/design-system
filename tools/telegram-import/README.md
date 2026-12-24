# cf-telegram

Imports Telegram sticker and emoji packs into `packages/design-system-stickers`. It downloads the original files through MTProto with [Kurigram](https://github.com/kurigram-org/kurigram), the maintained fork of Pyrogram, and then runs the generator of the package.

It needs [uv](https://docs.astral.sh/uv/), Node.js, and FFmpeg with `libvpx-vp9`. Run `npm ci` and `npm run build --workspace @cofob/design-system-assets` first.

## Sign in

Get an API ID and hash on <https://my.telegram.org>, and set them in the environment:

```sh
export TELEGRAM_API_ID=… TELEGRAM_API_HASH=…
```

The first run asks for the phone number and the code of the account. With `TELEGRAM_BOT_TOKEN` the tool signs in as a bot instead. A bot can import packs by name, but it cannot use `--account`.

The session is in `$XDG_STATE_HOME/cf-telegram`, by default `~/.local/state/cf-telegram`. It gives full access to the account. Do not copy it.

## Import

```sh
cd tools/telegram-import
uv run cf-telegram import t.me/addemoji/ExamplePack t.me/addstickers/animated_chris
uv run cf-telegram import animated-emoji          # the standard Telegram emoji
uv run cf-telegram import --account --dry-run     # list all packs of the account
uv run cf-telegram import --account               # import them
```

The tool fills in the type, title, source link, directory name, and component prefix, and adds the pack to `scripts/packs.json`. To choose the names of one new pack, use `--slug` and `--prefix`. Importing a pack again updates it.

`--account` takes the packs that the account has added. It does not take archived packs, favorites, or recent stickers. Packs that are already imported are skipped, unless you add `--update`. `--only stickers`, `--only emoji`, and `--exclude <pack>` limit the import. If a pack fails, the others continue, and the next run tries it again without downloading complete files twice.

Telegram sometimes does not serve single files and answers each request with a wait time. `--skip-unavailable` imports the pack without them, up to 3 files. The other items keep their numbers.

Then [upload the media](../../docs/OPERATIONS.md#sticker-media).

To download only the original files, use `uv run cf-telegram fetch <pack> --out-dir <directory>`.

## Test

```sh
uv run pytest
uv run ruff check
uv run ruff format --check
```
