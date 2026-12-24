"""Reads sticker and emoji packs through MTProto."""

import asyncio
import hashlib
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Literal

from pyrogram.errors import FloodWait, RPCError
from pyrogram.file_id import FileId, FileType
from pyrogram.raw import functions, types

from .names import ANIMATED_EMOJI

PackType = Literal["sticker", "emoji"]
FORMATS = {"application/x-tgsticker": "tgs", "video/webm": "webm", "image/webp": "webp"}
PARALLEL_DOWNLOADS = 4
DOWNLOAD_ATTEMPTS = 3
# More failures than this are a connection problem, not files that Telegram does not serve.
MAX_UNAVAILABLE = 3


@dataclass(frozen=True)
class PackItem:
    document: Any
    emoji: str
    format: str
    needs_repainting: bool

    @property
    def file(self) -> str:
        return f"{self.document.id}.{self.format}"


@dataclass(frozen=True)
class Pack:
    key: str
    type: PackType
    title: str
    source_url: str
    items: list[PackItem]
    # One of the sets that Telegram itself uses, not a pack that users add.
    system: bool = False

    @property
    def size(self) -> int:
        return sum(item.document.size for item in self.items)


def _item(document: Any, emojis: dict[int, str], key: str) -> PackItem:
    alt = ""
    needs_repainting = False
    for attribute in document.attributes:
        if isinstance(attribute, types.DocumentAttributeSticker | types.DocumentAttributeCustomEmoji):
            alt = attribute.alt
            needs_repainting = bool(getattr(attribute, "text_color", False))
    if document.mime_type not in FORMATS:
        raise ValueError(f"{key} has a file of an unsupported type: {document.mime_type}")
    return PackItem(
        document=document,
        emoji=alt or emojis.get(document.id, ""),
        format=FORMATS[document.mime_type],
        needs_repainting=needs_repainting,
    )


async def read_pack(client: Any, name: str) -> Pack:
    system = name == ANIMATED_EMOJI
    stickerset = (
        types.InputStickerSetAnimatedEmoji() if system else types.InputStickerSetShortName(short_name=name)
    )
    result = await client.invoke(functions.messages.GetStickerSet(stickerset=stickerset, hash=0))
    info = result.set
    emojis = {document_id: pack.emoticon for pack in result.packs for document_id in pack.documents}
    link = "addemoji" if info.emojis else "addstickers"
    return Pack(
        key=info.short_name,
        type="emoji" if system or info.emojis else "sticker",
        title=info.title,
        source_url=f"https://t.me/{link}/{info.short_name}",
        items=[_item(document, emojis, info.short_name) for document in result.documents],
        system=system,
    )


async def account_packs(client: Any, only: PackType | None = None) -> list[str]:
    """Short names of the packs that the account has added, in its order."""
    if (await client.get_me()).is_bot:
        raise PermissionError("A bot has no packs. Sign in with an account: unset TELEGRAM_BOT_TOKEN.")
    requests = {
        "sticker": functions.messages.GetAllStickers(hash=0),
        "emoji": functions.messages.GetEmojiStickers(hash=0),
    }
    names: list[str] = []
    for kind, request in requests.items():
        if only in (None, kind):
            names += [info.short_name for info in (await client.invoke(request)).sets]
    return list(dict.fromkeys(names))


async def _download(client: Any, item: PackItem, target: Path) -> str:
    """Downloads one file unless a complete copy exists. Returns its SHA-256."""
    document = item.document
    if target.exists() and target.stat().st_size == document.size:
        return hashlib.sha256(target.read_bytes()).hexdigest()
    file_id = FileId(
        file_type=FileType.STICKER,
        dc_id=document.dc_id,
        media_id=document.id,
        access_hash=document.access_hash,
        file_reference=document.file_reference,
    )
    content = b""
    for _ in range(DOWNLOAD_ATTEMPTS):
        try:
            content = b"".join([chunk async for chunk in client.get_file(file_id, file_size=document.size)])
        except FloodWait as error:
            # The client waits only for short pauses during a download.
            await asyncio.sleep(error.value)
            continue
        if len(content) == document.size:
            partial = target.with_suffix(".part")
            partial.write_bytes(content)
            partial.replace(target)
            return hashlib.sha256(content).hexdigest()
    raise OSError(f"{target.name} has {len(content)} bytes, expected {document.size}.")


async def download_pack(
    client: Any, pack: Pack, directory: Path, *, skip_unavailable: bool = False
) -> list[int]:
    """Writes the original files and pack.json. The generator of the stickers package reads them.

    Returns the positions of the files that Telegram did not serve. The manifest keeps these items, so that
    the other items keep their numbers.
    """
    directory.mkdir(parents=True, exist_ok=True)
    slots = asyncio.Semaphore(PARALLEL_DOWNLOADS)

    unavailable: list[int] = []

    async def download(position: int, item: PackItem) -> str | None:
        async with slots:
            try:
                return await _download(client, item, directory / item.file)
            except (RPCError, OSError):
                if not skip_unavailable or len(unavailable) >= min(MAX_UNAVAILABLE, len(pack.items) - 1):
                    raise
                unavailable.append(position)
                return None

    async with asyncio.TaskGroup() as group:
        tasks = [group.create_task(download(*entry)) for entry in enumerate(pack.items, 1)]
    manifest = {
        "version": 1,
        "key": pack.key,
        "type": pack.type,
        "system": pack.system,
        "title": pack.title,
        "sourceUrl": pack.source_url,
        "items": [
            {
                "id": str(item.document.id),
                "emoji": item.emoji,
                "format": item.format,
                "file": item.file,
                "needsRepainting": item.needs_repainting,
                **({"sha256": task.result()} if task.result() else {"unavailable": True}),
            }
            for item, task in zip(pack.items, tasks, strict=True)
        ],
    }
    (directory / "pack.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return sorted(unavailable)
