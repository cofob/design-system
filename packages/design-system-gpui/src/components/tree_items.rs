//! The items of a [`crate::Tree`] and their moves.

use std::rc::Rc;

use gpui::{App, SharedString, Window};

/// An item of a [`crate::Tree`]. A pair of an identifier and a label is an item too.
#[derive(Clone)]
pub struct TreeItem {
    pub id: SharedString,
    pub label: SharedString,
    pub children: Vec<TreeItem>,
    pub(crate) icon: Option<Rc<[u8]>>,
    pub(crate) actions: Rc<[TreeAction]>,
    pub(crate) disabled: bool,
    pub(crate) muted: bool,
    pub(crate) link: bool,
}

impl TreeItem {
    pub fn new(id: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            children: Vec::new(),
            icon: None,
            actions: Rc::default(),
            disabled: false,
            muted: false,
            link: false,
        }
    }

    pub fn child(mut self, child: impl Into<TreeItem>) -> Self {
        self.children.push(child.into());
        self
    }

    pub fn children(mut self, children: impl IntoIterator<Item = impl Into<TreeItem>>) -> Self {
        self.children.extend(children.into_iter().map(Into::into));
        self
    }

    /// The text of an SVG file.
    pub fn icon(mut self, icon: impl AsRef<[u8]>) -> Self {
        self.icon = Some(icon.as_ref().into());
        self
    }

    /// Small buttons at the end of the row.
    pub fn actions(mut self, actions: impl IntoIterator<Item = TreeAction>) -> Self {
        self.actions = actions.into_iter().collect();
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// Makes the item less visible.
    pub fn muted(mut self, muted: bool) -> Self {
        self.muted = muted;
        self
    }

    /// The item is a page. In a tree with links, the value is the page that the application shows now.
    pub fn link(mut self) -> Self {
        self.link = true;
        self
    }
}

impl<I: Into<SharedString>, L: Into<SharedString>> From<(I, L)> for TreeItem {
    fn from((id, label): (I, L)) -> Self {
        Self::new(id, label)
    }
}

type ActionHandler = Rc<dyn Fn(&mut Window, &mut App)>;

/// A small button in a row of a [`crate::Tree`].
#[derive(Clone)]
pub struct TreeAction {
    pub(crate) label: SharedString,
    pub(crate) icon: Rc<[u8]>,
    pub(crate) active: bool,
    pub(crate) on_select: ActionHandler,
}

impl TreeAction {
    /// The label is the name for screen readers and the tooltip. The icon is the text of an SVG file.
    pub fn new(
        label: impl Into<SharedString>,
        icon: impl AsRef<[u8]>,
        on_select: impl Fn(&mut Window, &mut App) + 'static,
    ) -> Self {
        Self {
            label: label.into(),
            icon: icon.as_ref().into(),
            active: false,
            on_select: Rc::new(on_select),
        }
    }

    /// The button is always visible, and not only below the pointer.
    pub fn active(mut self, active: bool) -> Self {
        self.active = active;
        self
    }
}

/// The place of moved items next to another item.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TreePlace {
    Before,
    After,
    Inside,
}

/// A move of items in a [`crate::Tree`]. Use [`move_tree_items`] to do it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct TreeMove {
    pub ids: Vec<SharedString>,
    pub target: SharedString,
    pub place: TreePlace,
}

/// A move by one step: up, down, into the item before, or out of the parent.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TreeDirection {
    Up,
    Down,
    In,
    Out,
}

/// The items from the root to the item with the identifier, or an empty list.
pub(crate) fn find_path<'a>(items: &'a [TreeItem], id: &str) -> Vec<&'a TreeItem> {
    for item in items {
        if item.id == id {
            return vec![item];
        }
        let path = find_path(&item.children, id);
        if !path.is_empty() {
            return [vec![item], path].concat();
        }
    }
    Vec::new()
}

/// The open items together with the parents of `ids`, so that these items are visible.
pub(crate) fn expand_parents(
    items: &[TreeItem],
    ids: &[SharedString],
    expanded: &[SharedString],
) -> Vec<SharedString> {
    let mut expanded = expanded.to_vec();
    for id in ids {
        let path = find_path(items, id);
        for parent in path.iter().rev().skip(1).rev() {
            if !expanded.contains(&parent.id) {
                expanded.push(parent.id.clone());
            }
        }
    }
    expanded
}

/// The identifiers in the order of the tree, without the items below another one of them.
pub(crate) fn collect_ids(items: &[TreeItem], ids: &[SharedString]) -> Vec<SharedString> {
    items
        .iter()
        .flat_map(|item| {
            if ids.contains(&item.id) {
                vec![item.id.clone()]
            } else {
                collect_ids(&item.children, ids)
            }
        })
        .collect()
}

/// The items after a move. They stay as they are if the target is one of the moved items or below it.
pub fn move_tree_items(items: &[TreeItem], change: &TreeMove) -> Vec<TreeItem> {
    fn take(items: &[TreeItem], ids: &[SharedString], moved: &mut Vec<TreeItem>) -> Vec<TreeItem> {
        let mut rest = Vec::new();
        for item in items {
            if ids.contains(&item.id) {
                moved.push(item.clone());
            } else {
                rest.push(TreeItem {
                    children: take(&item.children, ids, moved),
                    ..item.clone()
                });
            }
        }
        rest
    }
    fn put(items: Vec<TreeItem>, change: &TreeMove, moved: &mut Vec<TreeItem>) -> Vec<TreeItem> {
        let mut next = Vec::new();
        for mut item in items {
            if item.id != change.target {
                item.children = put(item.children, change, moved);
                next.push(item);
                continue;
            }
            match change.place {
                TreePlace::Before => {
                    next.append(moved);
                    next.push(item);
                }
                TreePlace::After => {
                    next.push(item);
                    next.append(moved);
                }
                TreePlace::Inside => {
                    item.children.append(moved);
                    next.push(item);
                }
            }
        }
        next
    }
    let mut moved = Vec::new();
    let rest = take(items, &change.ids, &mut moved);
    let next = put(rest, change, &mut moved);
    // The target takes all moved items.
    if moved.is_empty() {
        next
    } else {
        items.to_vec()
    }
}

/// The move of items by one step, for buttons or a menu next to the drag. The step starts at the last identifier.
/// There is none at the end of the way.
pub fn find_tree_move(
    items: &[TreeItem],
    ids: &[SharedString],
    direction: TreeDirection,
) -> Option<TreeMove> {
    let path = find_path(items, ids.last()?);
    let item = path.last()?;
    let parent = path.iter().rev().nth(1);
    let siblings = parent.map_or(items, |parent| &parent.children);
    let index = siblings.iter().position(|other| other.id == item.id)?;
    let free = |other: &&TreeItem| !ids.contains(&other.id);
    let previous = siblings[..index].iter().rev().find(free);
    let (target, place) = match direction {
        TreeDirection::Up => (previous, TreePlace::Before),
        TreeDirection::Down => (siblings[index + 1..].iter().find(free), TreePlace::After),
        TreeDirection::In => (previous, TreePlace::Inside),
        TreeDirection::Out => (parent.copied(), TreePlace::After),
    };
    Some(TreeMove {
        ids: collect_ids(items, ids),
        target: target?.id.clone(),
        place,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn items() -> Vec<TreeItem> {
        vec![
            TreeItem::new("album", "Album")
                .child(("intro", "Intro"))
                .child(("song", "Song")),
            ("bonus", "Bonus").into(),
        ]
    }

    fn text(items: &[TreeItem]) -> String {
        items
            .iter()
            .map(|item| {
                if item.children.is_empty() {
                    item.id.to_string()
                } else {
                    format!("{}({})", item.id, text(&item.children))
                }
            })
            .collect::<Vec<_>>()
            .join(" ")
    }

    #[test]
    fn moves_items_by_one_step() {
        let step = |id: &'static str, direction| {
            find_tree_move(&items(), &[id.into()], direction)
                .map(|change| text(&move_tree_items(&items(), &change)))
        };
        assert_eq!(
            step("song", TreeDirection::Up).unwrap(),
            "album(song intro) bonus"
        );
        assert_eq!(step("song", TreeDirection::Down), None);
        assert_eq!(
            step("song", TreeDirection::In).unwrap(),
            "album(intro(song)) bonus"
        );
        assert_eq!(
            step("song", TreeDirection::Out).unwrap(),
            "album(intro) song bonus"
        );
        assert_eq!(
            step("bonus", TreeDirection::In).unwrap(),
            "album(intro song bonus)"
        );
    }

    #[test]
    fn keeps_items_that_would_move_into_themselves() {
        let change = TreeMove {
            ids: vec!["album".into()],
            target: "song".into(),
            place: TreePlace::Inside,
        };
        assert_eq!(
            text(&move_tree_items(&items(), &change)),
            "album(intro song) bonus"
        );
    }

    #[test]
    fn opens_the_parents_of_an_item() {
        assert_eq!(expand_parents(&items(), &["song".into()], &[]), ["album"]);
        assert!(expand_parents(&items(), &["bonus".into()], &[]).is_empty());
    }
}
