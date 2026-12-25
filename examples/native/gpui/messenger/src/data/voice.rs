//! The voice messages of the first data. Their sound is made from the levels.

use std::f32::consts::TAU;

use super::random::Random;

pub const RATE: u32 = 8000;

/// The levels of `voice:3`.
pub fn levels(src: &str) -> Vec<f32> {
    let seed: u32 = src
        .strip_prefix("voice:")
        .and_then(|seed| seed.parse().ok())
        .unwrap_or_default();
    let mut random = Random::new(seed);
    (0..48)
        .map(|index| {
            let word = (f64::from(index) * 0.55 + f64::from(seed)).sin() > -0.55;
            let level = 0.35 + random.next() * 0.65;
            ((if word { level } else { 0.12 * level }) * 100.).round() as f32 / 100.
        })
        .collect()
}

/// A humming voice.
pub fn hum(duration: f32, levels: &[f32]) -> Vec<f32> {
    let length = (duration * RATE as f32).round() as usize;
    let mut phase = 0_f32;
    (0..length)
        .map(|index| {
            let position = index as f32 / length as f32 * levels.len().saturating_sub(1) as f32;
            let at = |index: f32| levels.get(index as usize).copied().unwrap_or(0.);
            let (left, right) = (at(position.floor()), at(position.ceil()));
            let level = left + (right - left) * position.fract();
            phase += TAU * (130. + 30. * (index as f32 / 2600.).sin()) / RATE as f32;
            phase %= TAU;
            let sound = phase.sin() + 0.5 * (2. * phase).sin() + 0.25 * (3. * phase).sin();
            sound * level * 0.35
        })
        .collect()
}
