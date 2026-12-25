use crate::types::Id;

const SITE: &str = "https://sticks.cfb.wtf";

pub struct Sticker {
    pub number: &'static str,
    pub label: &'static str,
    pub emoji: &'static str,
    /// The first picture, or the only one.
    still: &'static str,
    animation: Option<&'static str>,
}

/// Stickers of one author.
pub struct Pack {
    pub id: &'static str,
    pub label: &'static str,
    pub source: &'static str,
    pub stickers: &'static [Sticker],
}

impl Pack {
    pub fn sticker_id(&self, sticker: &Sticker) -> Id {
        format!("{}/{}", self.id, sticker.number).into()
    }
}

const fn animated(
    number: &'static str,
    label: &'static str,
    emoji: &'static str,
    still: &'static str,
    animation: &'static str,
) -> Sticker {
    Sticker {
        number,
        label,
        emoji,
        still,
        animation: Some(animation),
    }
}

const fn still(
    number: &'static str,
    label: &'static str,
    emoji: &'static str,
    still: &'static str,
) -> Sticker {
    Sticker {
        number,
        label,
        emoji,
        still,
        animation: None,
    }
}

/// The last texts are parts of the names of the files.
pub const PACKS: &[Pack] = &[
    Pack {
        id: "animated-chris",
        label: "Mouse",
        source: "https://t.me/addstickers/animated_chris",
        stickers: &[
            animated("002", "Surprised", "👀", "42213f9b4885", "84fc0ddd8504"),
            animated("004", "Laughing", "😄", "fc798e78ceb4", "6cee1a9e96d5"),
            animated("010", "Birthday cake", "🎂", "1ddf33895ba9", "ad549829fd42"),
            animated("012", "Camera", "📷", "095c9531ce36", "2ea56ef2137b"),
            animated("013", "Cheese", "🧀", "d8cc5e7b1780", "434479f5b12a"),
            animated("015", "Confused", "🤔", "3897001dd704", "67fd0d9babfb"),
            animated("017", "Alarmed", "❗", "bab8e6e3fbdd", "d0602f32650a"),
            animated("026", "Thumbs up", "👍", "5ac591653627", "708d5f80b56c"),
            animated("027", "Coffee", "☕", "4e9c02a4c464", "3268f84b1f50"),
            animated("029", "Happy", "😊", "b8418ab5d97c", "b479ab9af53c"),
            animated("035", "Big smile", "😁", "2cd9cc8176fd", "f3fd1d75bda6"),
        ],
    },
    Pack {
        id: "ph-silver",
        label: "Fox",
        source: "https://t.me/addstickers/PhSilver",
        stickers: &[
            still("001", "Loud fox", "😮", "a52e82197e7e"),
            still("011", "Hungry fox", "😋", "3004f23cf8f8"),
            still("016", "Laughing fox", "😄", "dab72e6f0a94"),
            still("020", "Tired fox", "😴", "3e21f811c471"),
            still("021", "Sleeping fox", "💤", "d4507d49bf7d"),
            still("033", "Serious fox", "😐", "833d32c61ad3"),
            still("040", "Doubtful fox", "🤨", "8d4424605d90"),
            still("072", "Calm fox", "🙂", "47b5bc4f7e1e"),
            still("073", "Curious fox", "🤔", "cf5a24c8b007"),
            still("076", "Joking fox", "😝", "ba4f3c4d1e6c"),
            still("077", "Content fox", "😊", "e6925a54f0bf"),
            still("083", "Fox in autumn", "🍂", "de275415e0d0"),
            still("104", "Two foxes", "🤗", "9bb5d6a6aded"),
        ],
    },
];

pub fn find_sticker(id: &str) -> Option<(&'static Pack, &'static Sticker)> {
    let (pack, number) = id.split_once('/')?;
    let pack = PACKS.iter().find(|item| item.id == pack)?;
    let sticker = pack.stickers.iter().find(|item| item.number == number)?;
    Some((pack, sticker))
}

/// The addresses of the still picture and of the animation.
pub fn sticker_files(pack: &Pack, sticker: &Sticker) -> (String, Option<String>) {
    let file = |name: String| format!("{SITE}/{}/{}.{name}.webp", pack.id, sticker.number);
    match sticker.animation {
        Some(animation) => (
            file(format!("first-frame.{}", sticker.still)),
            Some(file(format!("animated.{animation}"))),
        ),
        None => (file(sticker.still.into()), None),
    }
}
