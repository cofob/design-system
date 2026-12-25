use jiff::{SignedDuration, Timestamp};

use super::{people::ME, random::Random};
use crate::types::{Content, Message, Status};

const PARTS: [&str; 8] = [
    "sidebar",
    "search",
    "date field",
    "table",
    "upload",
    "settings page",
    "login form",
    "menu",
];
const STATES: [&str; 5] = [
    "on phones",
    "in the dark theme",
    "with a slow network",
    "after a reload",
    "in Firefox",
];
/// `{part}` and `{state}` get another word in each message.
const LINES: [&str; 18] = [
    "The {part} has a wrong height {state}.",
    "I will look at the {part} after lunch.",
    "The {part} works {state} now.",
    "Can somebody review the change of the {part}?",
    "Merged. The {part} is in the next release.",
    "The test for the {part} fails {state}. The log has no error.",
    "I removed 40 lines from the {part}, and nothing changed.",
    "Good.",
    "Thanks.",
    "I see the same here.",
    "Done.",
    "The build is green again.",
    "Let us talk about it tomorrow.",
    "Do we still need the old {part}?",
    "Two people wrote about the {part}. It is slow {state}, but only with many rows. I measured it: 180 ms for the first view and 12 ms after that.",
    "The fix is one line:\n\n```css\nmin-inline-size: 0;\n```",
    "Run `npm test` before you merge, please.",
    "The plan:\n\n1. Fix the tests\n2. Merge\n3. Release on Thursday",
];
const AUTHORS: [&str; 6] = ["mei", "sam", "priya", ME, "sam", "mei"];

pub const LENGTH: usize = 4000;

/// Three months of a team. The messages are the same for each start time.
pub fn long_chat(now: Timestamp) -> Vec<Message> {
    let mut random = Random::new(7);
    let end = now.as_millisecond() - 3 * 60 * 60_000;
    let start = now.as_millisecond() - 92 * 24 * 60 * 60_000;
    let step = (end - start) as f64 / LENGTH as f64;
    let mut time = start as f64;
    let mut author = ME;
    let mut messages: Vec<Message> = (0..LENGTH)
        .map(|index| {
            if random.next() > 0.35 {
                author = random.pick(&AUTHORS);
            }
            let pause = if random.next() > 0.94 { 8. } else { 0.4 };
            time += step * pause * (0.5 + random.next());
            let line = random.pick(&LINES);
            let (part, state) = (random.pick(&PARTS), random.pick(&STATES));
            let reply_to = (index > 10 && random.next() > 0.92)
                .then(|| index - 1 - (random.next() * 8.) as usize)
                .map(|index| format!("long-{index}").into());
            let reactions = (random.next() > 0.9).then(|| {
                let person = if author == "sam" { "mei" } else { "sam" };
                let emoji = random.pick(&["👍", "🎉", "👀"]);
                (emoji.into(), vec![person.into()])
            });
            Message {
                id: format!("long-{index}").into(),
                author: author.into(),
                time: Timestamp::from_millisecond(time as i64).unwrap_or(now),
                content: Content::text(line.replace("{part}", part).replace("{state}", state)),
                reply_to,
                forwarded_from: None,
                event: false,
                edited: false,
                status: (author == ME).then_some(Status::Read),
                reactions: reactions.into_iter().collect(),
            }
        })
        .collect();
    // The random steps end some days too early.
    let rest = SignedDuration::from_millis(end - time as i64);
    for message in &mut messages {
        message.time += rest;
    }
    messages
}
