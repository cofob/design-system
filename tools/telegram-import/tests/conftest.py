from types import SimpleNamespace

import pytest
from pyrogram.raw import functions, types

SET_ID = types.InputStickerSetID(id=1, access_hash=1)
CONTENT = {}


def document(document_id, mime_type="image/webp", content=b"webp", custom=False, text_color=False, alt="🦊"):
    attribute = (
        types.DocumentAttributeCustomEmoji(alt=alt, stickerset=SET_ID, text_color=text_color)
        if custom
        else types.DocumentAttributeSticker(alt=alt, stickerset=SET_ID)
    )
    CONTENT[document_id] = content
    return types.Document(
        id=document_id,
        access_hash=1,
        file_reference=b"",
        date=0,
        mime_type=mime_type,
        size=len(content),
        dc_id=2,
        attributes=[attribute],
    )


class FakeClient:
    """Answers the raw requests that the tool sends."""

    def __init__(self, sets, *, is_bot=False, animated_emoji=None):
        self.sets = sets
        self.is_bot = is_bot
        self.animated_emoji = animated_emoji
        self.downloads = []
        self.truncated = set()

    async def get_me(self):
        return SimpleNamespace(is_bot=self.is_bot)

    async def invoke(self, request):
        if isinstance(request, functions.messages.GetStickerSet):
            if isinstance(request.stickerset, types.InputStickerSetAnimatedEmoji):
                name = self.animated_emoji
            else:
                name = request.stickerset.short_name
            if name not in self.sets:
                raise ValueError("STICKERSET_INVALID")
            emojis, documents = self.sets[name]
            info = types.StickerSet(
                id=1,
                access_hash=1,
                title=f"Title of {name}",
                short_name=name,
                count=len(documents),
                hash=0,
                emojis=emojis,
            )
            packs = [types.StickerPack(emoticon="👍", documents=[item.id for item in documents])]
            return types.messages.StickerSet(set=info, packs=packs, keywords=[], documents=documents)
        want_emoji = isinstance(request, functions.messages.GetEmojiStickers)
        sets = [
            SimpleNamespace(short_name=name)
            for name, (emojis, _) in self.sets.items()
            if emojis == want_emoji
        ]
        return SimpleNamespace(sets=sets)

    async def get_file(self, file_id, file_size=0):
        self.downloads.append(file_id.media_id)
        content = CONTENT[file_id.media_id]
        yield content[:-1] if file_id.media_id in self.truncated else content


@pytest.fixture
def client():
    return FakeClient(
        {
            "PhSilver": (False, [document(1), document(2, "video/webm", b"webm")]),
            "FoxPack_by_fStikBot": (False, [document(3, "application/x-tgsticker", b"tgs")]),
            "TintEmoji": (True, [document(4, custom=True, text_color=True)]),
        }
    )
