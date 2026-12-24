import pytest

from cf_telegram.names import pack_names, parse_pack


@pytest.mark.parametrize(
    ("value", "name"),
    [
        ("https://t.me/addemoji/FoxEmoji", "FoxEmoji"),
        ("t.me/addstickers/animated_chris", "animated_chris"),
        ("https://t.me/addstickers/animated_chris/?x=1", "animated_chris"),
        ("tg://addemoji?set=FoxEmoji", "FoxEmoji"),
        ("PhSilver", "PhSilver"),
        ("animated-emoji", "animated-emoji"),
    ],
)
def test_parse_pack(value, name):
    assert parse_pack(value) == name


@pytest.mark.parametrize(
    "value",
    ["https://example.com/addemoji/Fox", "t.me/durov", "tg://resolve?domain=x", "t.me/addemoji/", "../x", ""],
)
def test_parse_pack_rejects(value):
    with pytest.raises(ValueError):
        parse_pack(value)


@pytest.mark.parametrize(
    ("short_name", "slug", "prefix"),
    [
        ("FlunkyAll_by_fStikBot", "flunky-all", "FlunkyAll"),
        ("animated_chris", "animated-chris", "AnimatedChris"),
        ("NFTGifts", "nft-gifts", "NftGifts"),
        ("4cats", "pack-4cats", "Pack4cats"),
        ("___", "pack", "Pack"),
    ],
)
def test_pack_names(short_name, slug, prefix):
    assert pack_names(short_name, [], []) == (slug, prefix)


def test_pack_names_are_unique():
    assert pack_names("Fox_by_abot", ["fox"], ["Fox"]) == ("fox-v2", "FoxV2")
    # Prefixes that differ only in case would overwrite each other on some file systems.
    assert pack_names("FOX", [], ["fox", "FoxV2"]) == ("fox-v3", "FoxV3")
