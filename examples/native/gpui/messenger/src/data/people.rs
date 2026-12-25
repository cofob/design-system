use crate::types::Person;

pub const ME: &str = "me";

/// The user is the first one.
pub const PEOPLE: &[Person] = &[
    person("me", "Robin Vale", "robin", "+00 555 0100", "", 0),
    person(
        "ada",
        "Ada Reyes",
        "ada",
        "+00 555 0112",
        "Maps, trails, and tea.",
        0,
    ),
    person(
        "tomas",
        "Tomas Lind",
        "tomas",
        "+00 555 0127",
        "Carpenter. I answer in the evening.",
        25,
    ),
    person(
        "mei",
        "Mei Okafor",
        "mei",
        "+00 555 0134",
        "Frontend developer.",
        0,
    ),
    person(
        "jonas",
        "Jonas Weir",
        "jonas",
        "+00 555 0148",
        "Away until Monday.",
        1500,
    ),
    person(
        "priya",
        "Priya Sand",
        "priya",
        "+00 555 0153",
        "Designer.",
        0,
    ),
    person("leo", "Leo Marsh", "leo", "+00 555 0166", "", 190),
    person(
        "nora",
        "Nora Quist",
        "nora",
        "+00 555 0171",
        "Reads two books at the same time.",
        4400,
    ),
    person(
        "sam",
        "Sam Oduya",
        "sam",
        "+00 555 0189",
        "Backend developer.",
        0,
    ),
];

const fn person(
    id: &'static str,
    name: &'static str,
    username: &'static str,
    phone: &'static str,
    about: &'static str,
    last_seen: u32,
) -> Person {
    Person {
        id,
        name,
        username,
        phone,
        about,
        last_seen,
    }
}

/// Everyone except the user.
pub fn contacts() -> &'static [Person] {
    &PEOPLE[1..]
}

pub fn find_person(id: &str) -> Option<&'static Person> {
    PEOPLE.iter().find(|person| person.id == id)
}

pub fn find_username(username: &str) -> Option<&'static Person> {
    PEOPLE.iter().find(|person| person.username == username)
}

pub fn person_name(id: &str) -> &'static str {
    find_person(id).map_or("Deleted account", |person| person.name)
}

pub fn first_name(id: &str) -> &'static str {
    if id == ME {
        return "You";
    }
    let name = person_name(id);
    name.split(' ').next().unwrap_or(name)
}
