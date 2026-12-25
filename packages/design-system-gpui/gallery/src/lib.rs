//! The showroom app: the documentation, and one page for each component of the cofob design system.

mod component_page;
mod controls;
mod docs;
mod document_pages;
mod drawings;
mod example;
mod gallery;
mod icons;
pub mod last_page;
mod pages;
mod place;
mod text;

pub use gallery::Gallery;
pub use pages::{PAGES, Page};
pub use place::Place;
