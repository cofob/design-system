//! The levels of a sound as bars.

use std::rc::Rc;

use gpui::{
    Bounds, ContentMask, Hsla, IntoElement, Pixels, Styled as _, Window, canvas, fill, point, size,
};

/// The number of bars.
pub(crate) const BARS: usize = 40;

/// Changes the number of levels. Each new level is the largest one of its part.
fn resample(levels: &[f32], count: usize) -> Vec<f32> {
    if levels.is_empty() {
        return vec![0.; count];
    }
    (0..count)
        .map(|index| {
            let start = index * levels.len() / count;
            let end = ((index + 1) * levels.len() / count).max(start + 1);
            levels[start..end].iter().copied().fold(0., f32::max)
        })
        .collect()
}

/// Fills its parent with bars for levels from 0 to 1. The bars before `part` have the first color.
pub(crate) fn waveform(
    levels: Rc<[f32]>,
    part: Option<f32>,
    done: Hsla,
    rest: Hsla,
) -> impl IntoElement {
    canvas(
        |_, _, _| {},
        move |bounds, (), window, _| {
            let levels = resample(&levels, BARS);
            paint(&levels, bounds, rest, window);
            if let Some(part) = part {
                let bounds_done = Bounds::new(
                    // The first bar has a round end that is a little outside.
                    bounds.origin - point(Pixels::from(1.), Pixels::ZERO),
                    size(bounds.size.width * part, bounds.size.height),
                );
                window.with_content_mask(
                    Some(ContentMask {
                        bounds: bounds_done,
                    }),
                    |window| {
                        paint(&levels, bounds, done, window);
                    },
                );
            }
        },
    )
    .size_full()
}

fn paint(levels: &[f32], bounds: Bounds<Pixels>, color: Hsla, window: &mut Window) {
    let width = window.rem_size() / 8.;
    let step = bounds.size.width / levels.len() as f32;
    for (index, level) in levels.iter().enumerate() {
        let height = (bounds.size.height - width) * 0.875 * level.clamp(0., 1.) + width;
        let center = point(
            bounds.left() + step * (index as f32 + 0.5),
            bounds.center().y,
        );
        let bar = Bounds::centered_at(center, size(width, height));
        window.paint_quad(fill(bar, color).corner_radii(width / 2.));
    }
}

#[cfg(test)]
mod tests {
    use super::resample;

    #[test]
    fn each_bar_is_the_largest_level_of_its_part() {
        assert_eq!(resample(&[0.1, 0.4, 0.9, 0.2], 2), [0.4, 0.9]);
        assert_eq!(resample(&[0.5, 1.], 4), [0.5, 0.5, 1., 1.]);
        assert_eq!(resample(&[], 3), [0., 0., 0.]);
    }
}
