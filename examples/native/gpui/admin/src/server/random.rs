/// Returns the same numbers from 0 to 1 for the same seed, so the demo data does not change.
pub struct Random(u32);

impl Random {
    pub const fn new(seed: u32) -> Self {
        Self(seed)
    }

    pub fn next(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x6d2b_79f5);
        let state = self.0;
        let mut value = (state ^ (state >> 15)).wrapping_mul(1 | state);
        value = value.wrapping_add((value ^ (value >> 7)).wrapping_mul(61 | value)) ^ value;
        f64::from(value ^ (value >> 14)) / 4_294_967_296.
    }

    /// A number from `min` to `max`.
    pub fn integer(&mut self, min: u32, max: u32) -> u32 {
        min + (self.next() * f64::from(max - min + 1)) as u32
    }

    pub fn pick<T: Clone>(&mut self, values: &[T]) -> T {
        values[(self.next() * values.len() as f64) as usize].clone()
    }

    pub fn hex(&mut self, length: usize) -> String {
        (0..length)
            .map(|_| char::from_digit((self.next() * 16.) as u32, 16).unwrap_or('0'))
            .collect()
    }
}
