import asyncio
import json
import subprocess

import pytest
from conftest import FakeClient, document

from cf_telegram import cli
from cf_telegram.telegram import account_packs, download_pack, read_pack
from cf_telegram.workspace import Workspace


@pytest.fixture
def workspace(tmp_path, monkeypatch):
    """A stickers package whose generator only writes the catalog."""
    (tmp_path / "scripts").mkdir()
    (tmp_path / "src/generated/catalogs").mkdir(parents=True)
    (tmp_path / "src/generated/catalogs/ph-silver.json").write_text("{}")
    entry = {"key": "PhSilver", "slug": "ph-silver", "componentPrefix": "PhSilver", "type": "sticker"}
    (tmp_path / "scripts/packs.json").write_text(json.dumps([entry]))
    result = Workspace(tmp_path)

    def generate(self, slug):
        assert (self.cache(slug) / "pack.json").exists()
        if slug in failing:
            raise subprocess.CalledProcessError(1, "generate")
        self._catalog(slug).write_text("{}")

    failing = set()
    monkeypatch.setattr(Workspace, "_run_generator", generate)
    monkeypatch.setattr(cli, "Workspace", lambda: result)
    object.__setattr__(result, "failing", failing)
    return result


def run_import(client, workspace, *argv):
    return asyncio.run(cli.import_packs(client, cli.parse_args(["import", *argv]), workspace))


def slugs(workspace):
    return [pack["slug"] for pack in workspace.packs()]


def test_download_writes_originals_and_manifest(client, tmp_path):
    async def download():
        await download_pack(client, await read_pack(client, "TintEmoji"), tmp_path)

    asyncio.run(download())
    manifest = json.loads((tmp_path / "pack.json").read_text())
    assert (tmp_path / "4.webp").read_bytes() == b"webp"
    assert manifest["type"] == "emoji"
    assert manifest["sourceUrl"] == "https://t.me/addemoji/TintEmoji"
    item = manifest["items"][0]
    assert (item["id"], item["emoji"], item["format"], item["needsRepainting"]) == ("4", "🦊", "webp", True)

    asyncio.run(download())
    assert client.downloads == [4], "a complete file is not downloaded again"


def test_truncated_download_fails(client, tmp_path):
    client.truncated.add(4)

    async def download():
        await download_pack(client, await read_pack(client, "TintEmoji"), tmp_path)

    with pytest.raises(ExceptionGroup) as error:
        asyncio.run(download())
    assert "expected 4" in str(error.value.exceptions[0])
    assert not list(tmp_path.iterdir())


def test_unavailable_file_keeps_its_position(client, workspace):
    client.truncated.add(1)
    assert len(run_import(client, workspace, "PhSilver")) == 1
    assert run_import(client, workspace, "PhSilver", "--skip-unavailable") == []
    items = json.loads((workspace.cache("ph-silver") / "pack.json").read_text())["items"]
    assert items[0]["unavailable"] is True
    assert "sha256" not in items[0]
    assert "unavailable" not in items[1]


def test_pack_without_any_file_fails(client, workspace):
    client.truncated.update((1, 2))
    assert len(run_import(client, workspace, "PhSilver", "--skip-unavailable")) == 1


def test_standard_emoji(workspace):
    sets = {"AnimatedEmojies": (False, [document(9, "application/x-tgsticker", b"tgs", alt="")])}
    client = FakeClient(sets, animated_emoji="AnimatedEmojies")
    assert run_import(client, workspace, "animated-emoji") == []
    assert workspace.packs()[-1] == {
        "key": "AnimatedEmojies",
        "slug": "telegram-emoji",
        "componentPrefix": "TelegramEmoji",
        "type": "emoji",
        "naming": "codepoint",
    }
    manifest = json.loads((workspace.cache("telegram-emoji") / "pack.json").read_text())
    assert manifest["system"] is True
    assert manifest["items"][0]["emoji"] == "👍"


def test_account_imports_new_packs(client, workspace, capsys):
    assert run_import(client, workspace, "--account") == []
    assert slugs(workspace) == ["ph-silver", "fox-pack", "tint-emoji"]
    assert sorted(client.downloads) == [3, 4]
    assert "Skipped 1 packs" in capsys.readouterr().out


def test_account_update_keeps_names(client, workspace):
    assert run_import(client, workspace, "--account", "--update", "--only", "stickers") == []
    assert slugs(workspace) == ["ph-silver", "fox-pack"]
    assert sorted(client.downloads) == [1, 2, 3]


def test_account_exclude_and_only(client, workspace):
    assert (
        run_import(client, workspace, "--account", "--exclude", "t.me/addstickers/foxpack_by_fstikbot") == []
    )
    assert slugs(workspace) == ["ph-silver", "tint-emoji"]


def test_dry_run_changes_nothing(client, workspace, capsys):
    before = workspace.packs()
    assert run_import(client, workspace, "--account", "--dry-run") == []
    assert workspace.packs() == before
    assert client.downloads == []
    assert "Found 2 packs with 2 items" in capsys.readouterr().out


def test_failed_pack_does_not_stop_others_and_can_resume(client, workspace):
    workspace.failing.add("fox-pack")
    failures = run_import(client, workspace, "--account")
    assert len(failures) == 1
    assert failures[0].startswith("FoxPack_by_fStikBot")
    assert slugs(workspace) == ["ph-silver", "tint-emoji"]

    workspace.failing.clear()
    client.downloads.clear()
    assert run_import(client, workspace, "--account") == []
    assert slugs(workspace) == ["ph-silver", "tint-emoji", "fox-pack"]
    assert client.downloads == []


def test_unknown_pack_is_reported(client, workspace):
    assert run_import(client, workspace, "Missing", "TintEmoji") == ["Missing: STICKERSET_INVALID"]
    assert slugs(workspace) == ["ph-silver", "tint-emoji"]


def test_bot_cannot_list_account(client):
    client.is_bot = True
    with pytest.raises(PermissionError, match="TELEGRAM_BOT_TOKEN"):
        asyncio.run(account_packs(client))


def test_names_of_existing_pack_cannot_change(client, workspace):
    failures = run_import(client, workspace, "PhSilver", "--slug", "other")
    assert "already has the names" in failures[0]


@pytest.mark.parametrize(
    "argv",
    [[], ["--account", "PhSilver"], ["PhSilver", "--update"], ["A", "B", "--slug", "x"], ["t.me/durov"]],
)
def test_invalid_arguments(argv):
    with pytest.raises(SystemExit):
        cli.parse_args(["import", *argv])


def test_credentials_are_required(monkeypatch):
    monkeypatch.delenv("TELEGRAM_API_ID", raising=False)
    with pytest.raises(SystemExit, match="TELEGRAM_API_ID"):
        cli.create_client()
