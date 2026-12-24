import argparse
import asyncio
import os
import subprocess
import sys
from pathlib import Path
from typing import Any

from pyrogram import Client
from pyrogram.errors import RPCError

from .names import ANIMATED_EMOJI, pack_names, parse_pack
from .telegram import Pack, account_packs, download_pack, read_pack
from .workspace import Workspace

# Seconds. Telegram can ask for a long pause when an account has many packs.
MAX_FLOOD_WAIT = 3600


def create_client() -> Client:
    """The session file gives full access to the account, so it stays private and outside the repository."""
    try:
        api_id, api_hash = os.environ["TELEGRAM_API_ID"], os.environ["TELEGRAM_API_HASH"]
    except KeyError as error:
        raise SystemExit(f"{error.args[0]} is not set. Get it on https://my.telegram.org.") from None
    bot_token = os.environ.get("TELEGRAM_BOT_TOKEN")
    state = Path(os.environ.get("XDG_STATE_HOME") or Path.home() / ".local" / "state") / "cf-telegram"
    state.mkdir(parents=True, exist_ok=True)
    state.chmod(0o700)
    return Client(
        "bot" if bot_token else "account",
        api_id=api_id,
        api_hash=api_hash,
        bot_token=bot_token,
        workdir=str(state),
        no_updates=True,
        sleep_threshold=MAX_FLOOD_WAIT,
    )


def describe(pack: Pack) -> str:
    return f"{pack.key}: {pack.title}, {len(pack.items)} {pack.type}, {pack.size / 1_000_000:.1f} MB"


async def fetch(client: Any, args: argparse.Namespace) -> list[str]:
    slugs: list[str] = []
    for name in args.packs:
        pack = await read_pack(client, name)
        slug, _ = ("telegram-emoji", "") if pack.system else pack_names(pack.key, slugs, [])
        slugs.append(slug)
        print(describe(pack), flush=True)
        await download_pack(client, pack, args.out_dir / slug)
    return []


async def import_packs(client: Any, args: argparse.Namespace, workspace: Workspace) -> list[str]:
    """Returns the packs that failed."""
    names = args.packs
    if args.account:
        excluded = {name.lower() for name in args.exclude}
        only = {"stickers": "sticker", "emoji": "emoji", None: None}[args.only]
        names = [name for name in await account_packs(client, only) if name.lower() not in excluded]
        if not args.update:
            existing = [name for name in names if workspace.is_generated(name)]
            names = [name for name in names if name not in existing]
            if existing:
                print(f"Skipped {len(existing)} packs that are already imported.", flush=True)

    failures: list[str] = []
    items = size = 0
    for position, name in enumerate(names, 1):
        try:
            pack = await read_pack(client, name)
            entry = workspace.entry(pack, args.slug, args.prefix)
            print(f"[{position}/{len(names)}] {describe(pack)} -> {entry['slug']}", flush=True)
            if not args.dry_run:
                skipped = await download_pack(
                    client, pack, workspace.cache(entry["slug"]), skip_unavailable=args.skip_unavailable
                )
                if skipped:
                    positions = ", ".join(map(str, skipped))
                    print(
                        f"{pack.key}: Telegram does not serve items {positions}.", file=sys.stderr, flush=True
                    )
                workspace.generate(entry)
        except (RPCError, OSError, ValueError, ExceptionGroup, subprocess.CalledProcessError) as error:
            reasons = error.exceptions if isinstance(error, ExceptionGroup) else [error]
            failures.append(f"{name}: {reasons[0]}")
            print(failures[-1], file=sys.stderr, flush=True)
        else:
            items += len(pack.items)
            size += pack.size
    action = "Found" if args.dry_run else "Imported"
    count = len(names) - len(failures)
    print(f"{action} {count} packs with {items} items. The originals have {size / 1_000_000:.1f} MB.")
    return failures


def pack_argument(value: str) -> str:
    try:
        return parse_pack(value)
    except ValueError as error:
        raise argparse.ArgumentTypeError(str(error)) from error


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    pack_help = f"t.me link, short name, or {ANIMATED_EMOJI} for the standard Telegram emoji"
    parser = argparse.ArgumentParser(
        prog="cf-telegram", description="Imports Telegram sticker and emoji packs."
    )
    commands = parser.add_subparsers(dest="command", required=True)

    fetch_parser = commands.add_parser("fetch", help="download the original files")
    fetch_parser.add_argument("packs", nargs="+", type=pack_argument, metavar="pack", help=pack_help)
    fetch_parser.add_argument("--out-dir", type=Path, required=True)

    parser_import = commands.add_parser("import", help="add packs to the stickers package")
    parser_import.add_argument("packs", nargs="*", type=pack_argument, metavar="pack", help=pack_help)
    parser_import.add_argument("--account", action="store_true", help="import all packs of the account")
    parser_import.add_argument("--only", choices=["stickers", "emoji"], help="with --account: one type")
    parser_import.add_argument(
        "--exclude",
        action="append",
        default=[],
        type=pack_argument,
        metavar="pack",
        help="with --account: skip a pack",
    )
    parser_import.add_argument("--update", action="store_true", help="with --account: also imported packs")
    parser_import.add_argument(
        "--skip-unavailable",
        action="store_true",
        help="import a pack without files that Telegram does not serve",
    )
    parser_import.add_argument("--dry-run", action="store_true", help="list the packs, change nothing")
    parser_import.add_argument("--slug", help="directory name of a single new pack")
    parser_import.add_argument("--prefix", help="component name prefix of a single new pack")

    args = parser.parse_args(argv)
    if args.command == "import":
        if args.account == bool(args.packs):
            parser_import.error("name the packs, or use --account")
        if not args.account and (args.only or args.exclude or args.update):
            parser_import.error("--only, --exclude, and --update need --account")
        if (args.slug or args.prefix) and len(args.packs) != 1:
            parser_import.error("--slug and --prefix need one pack")
    return args


async def run(args: argparse.Namespace) -> list[str]:
    async with create_client() as client:
        for session in Path(client.workdir).glob("*.session*"):
            session.chmod(0o600)
        if args.command == "fetch":
            return await fetch(client, args)
        return await import_packs(client, args, Workspace())


def main() -> None:
    args = parse_args()
    try:
        failures = asyncio.run(run(args))
    except (RPCError, OSError, ValueError) as error:
        raise SystemExit(f"cf-telegram: {error}") from None
    except ExceptionGroup as group:
        errors = "\n".join(str(error) for error in group.exceptions)
        raise SystemExit(f"cf-telegram: {errors}") from None
    if failures:
        raise SystemExit("Failed packs:\n" + "\n".join(failures))
