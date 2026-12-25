//! The notes of the first data. The texts are in `assets/notes`.

use jiff::Timestamp;

use crate::{
    format::Format,
    types::{Note, NoteVersion, YOU},
};

const DECISIONS: &str = include_str!("../../assets/notes/decisions.md");

/// The text before a heading.
fn before(heading: &str) -> String {
    let end = DECISIONS.find(heading).unwrap_or(DECISIONS.len());
    DECISIONS[..end].into()
}

pub fn notes(format: &Format) -> Vec<Note> {
    let note = |id: &'static str,
                title: &'static str,
                tags: &[&'static str],
                author: &'static str,
                updated_at: Timestamp,
                body: &'static str| Note {
        id: id.into(),
        title: title.into(),
        body: body.into(),
        tags: tags.iter().map(|tag| (*tag).into()).collect(),
        author: author.into(),
        updated_at,
        versions: Vec::new(),
    };
    let version =
        |id: &'static str, at, author: &'static str, title: &'static str, heading| NoteVersion {
            id: id.into(),
            at,
            author: author.into(),
            title: title.into(),
            body: before(heading).into(),
        };
    let ago = |days, time| format.days_ago(days, time);
    let mut decisions = note(
        "decisions",
        "Decisions",
        &["plan", "case"],
        YOU,
        ago(1, (16, 10)),
        DECISIONS,
    );
    decisions.versions = vec![
        version(
            "decisions-2",
            ago(2, (10, 0)),
            "mira",
            "Decisions",
            "## Sun cover",
        ),
        version("decisions-1", ago(5, (17, 30)), YOU, "Case", "## Radio"),
    ];
    vec![
        decisions,
        note(
            "new-station",
            "Prepare a new station",
            &["guide", "firmware"],
            "jonas",
            ago(3, (15, 50)),
            include_str!("../../assets/notes/new-station.md"),
        ),
        note(
            "parts",
            "Parts for one station",
            &["hardware", "plan"],
            "mira",
            ago(6, (10, 4)),
            include_str!("../../assets/notes/parts.md"),
        ),
        note(
            "test-site",
            "Test site at the river",
            &["field"],
            "tomas",
            ago(2, (8, 39)),
            include_str!("../../assets/notes/test-site.md"),
        ),
        note(
            "website-texts",
            "Texts for the website",
            &["website"],
            YOU,
            ago(1, (9, 2)),
            include_str!("../../assets/notes/website-texts.md"),
        ),
        note(
            "battery",
            "Battery measurements",
            &["hardware", "firmware"],
            "mira",
            ago(4, (12, 0)),
            include_str!("../../assets/notes/battery.md"),
        ),
        note(
            "meeting",
            "Meeting on Monday",
            &["plan"],
            "lena",
            ago(6, (11, 30)),
            include_str!("../../assets/notes/meeting.md"),
        ),
    ]
}
