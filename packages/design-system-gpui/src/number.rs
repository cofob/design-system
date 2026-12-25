//! Steps, limits, and calculations of numbers, with the rules of the web package.

/// What numbers a field accepts.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub(crate) struct NumberRules {
    pub(crate) min: Option<f64>,
    pub(crate) max: Option<f64>,
    /// No step means that arrows move by 1 and every number is valid.
    pub(crate) step: Option<f64>,
    /// Numbers between two steps are valid, and an arrow adds to the number.
    pub(crate) free: bool,
    pub(crate) maximum_fraction_digits: Option<usize>,
}

/// Integers at a decimal precision, so that 0.1 + 0.2 is 0.3.
struct DecimalScale(f64);

impl DecimalScale {
    fn new(values: &[f64]) -> Self {
        let places = |value: &f64| {
            let text = value.to_string();
            text.split_once('.').map_or(0, |(_, digits)| digits.len())
        };
        let places = values.iter().map(places).max().unwrap_or(0);
        Self(10_f64.powi(places as i32))
    }

    fn units(&self, value: f64) -> f64 {
        (value * self.0).round()
    }

    fn value(&self, units: f64) -> f64 {
        units / self.0
    }
}

impl NumberRules {
    fn step_size(&self) -> f64 {
        self.step.filter(|step| *step > 0.).unwrap_or(1.)
    }

    fn is_free(&self) -> bool {
        self.free || self.step.is_none()
    }

    /// Limits a number to `min` and to the highest step below `max`.
    fn clamp(&self, value: f64) -> f64 {
        let (min, max) = (self.min, self.max);
        if let (Some(min), Some(max)) = (min, max)
            && min > max
        {
            return value;
        }
        if let Some(min) = min.filter(|min| value < *min) {
            return min;
        }
        let Some(max) = max.filter(|max| value > *max) else {
            return value;
        };
        if self.is_free() {
            return max;
        }
        let (step, base) = (self.step_size(), min.unwrap_or(0.));
        let scale = DecimalScale::new(&[max, step, base]);
        let units = scale.units(max);
        let rest = (units - scale.units(base)).rem_euclid(scale.units(step));
        let aligned = scale.value(units - rest);
        if min.is_some_and(|min| aligned < min) {
            max
        } else {
            aligned
        }
    }

    /// Rounds a finished number to the allowed decimals and applies the limits.
    pub(crate) fn settle(&self, value: f64) -> f64 {
        let rounded = match self.maximum_fraction_digits {
            Some(digits) => {
                let factor = 10_f64.powi(digits as i32);
                // `+ 0.` turns -0 into 0.
                (value * factor).round() / factor + 0.
            }
            None => value,
        };
        self.clamp(rounded)
    }

    /// Moves by several steps. A tenth of a step is possible only if numbers between two steps are valid.
    pub(crate) fn step(&self, value: Option<f64>, steps: f64) -> f64 {
        let up = steps >= 0.;
        let (step, base) = (self.step_size(), self.min.unwrap_or(0.));
        let current = value.unwrap_or(0.);
        let next = if self.is_free() {
            self.settle(add(current, step, steps))
        } else {
            let scale = DecimalScale::new(&[current, step, base]);
            let (units, step_units) = (scale.units(current), scale.units(step));
            let rest = (units - scale.units(base)).rem_euclid(step_units);
            let first = match (rest == 0., up) {
                (true, true) => units + step_units,
                (true, false) => units - step_units,
                (false, true) => units - rest + step_units,
                (false, false) => units - rest,
            };
            let more = (steps.abs().round() - 1.).max(0.).copysign(steps);
            self.settle(add(scale.value(first), step, more))
        };
        // A value beyond a limit must not jump against the requested direction.
        if value.is_some() && next != current && (next > current) != up {
            current
        } else {
            next
        }
    }
}

fn add(value: f64, step: f64, count: f64) -> f64 {
    let (step_scale, count_scale) = (DecimalScale::new(&[step]), DecimalScale::new(&[count]));
    let units = step_scale.units(step) * count_scale.units(count);
    let change = step_scale.value(count_scale.value(units));
    let scale = DecimalScale::new(&[value, change]);
    scale.value(scale.units(value) + scale.units(change)) + 0.
}

/// Ten times the steps with Shift, a tenth with Alt.
pub(crate) fn scale_steps(steps: f64, modifiers: &gpui::Modifiers) -> f64 {
    if modifiers.shift {
        steps * 10.
    } else if modifiers.alt {
        steps / 10.
    } else {
        steps
    }
}

/// Reads a number. A comma is a decimal point.
pub(crate) fn parse(text: &str) -> Option<f64> {
    let text = text.trim().replace(',', ".").replace('−', "-");
    let number = |byte: u8| byte.is_ascii_digit() || b"+-.eE".contains(&byte);
    let value: f64 = text
        .bytes()
        .all(number)
        .then(|| text.parse().ok())
        .flatten()?;
    value.is_finite().then_some(value + 0.)
}

/// Calculates a text such as `1.5 / 2` or `(2 + 3) * 4`. Returns nothing for other texts.
pub(crate) fn calculate(text: &str) -> Option<f64> {
    if text.len() > 200 {
        return None;
    }
    let text: String = text
        .chars()
        .filter(|character| !character.is_whitespace())
        .map(|character| match character {
            ',' => '.',
            '−' => '-',
            '×' => '*',
            '÷' => '/',
            other => other,
        })
        .collect();
    let mut calculation = Calculation(&text);
    let result = calculation.sum()?;
    if !calculation.0.is_empty() || !result.is_finite() {
        return None;
    }
    // 15 digits remove the binary rounding error.
    format!("{result:.14e}")
        .parse::<f64>()
        .ok()
        .map(|value| value + 0.)
}

/// The rest of the text.
struct Calculation<'a>(&'a str);

impl Calculation<'_> {
    fn next(&mut self, characters: &[char]) -> Option<char> {
        let character = self
            .0
            .chars()
            .next()
            .filter(|next| characters.contains(next))?;
        self.0 = &self.0[1..];
        Some(character)
    }

    fn sum(&mut self) -> Option<f64> {
        let mut value = self.product()?;
        while let Some(sign) = self.next(&['+', '-']) {
            let other = self.product()?;
            value += if sign == '+' { other } else { -other };
        }
        Some(value)
    }

    fn product(&mut self) -> Option<f64> {
        let mut value = self.factor()?;
        while let Some(sign) = self.next(&['*', '/']) {
            let other = self.factor()?;
            value = if sign == '*' {
                value * other
            } else {
                value / other
            };
        }
        Some(value)
    }

    fn factor(&mut self) -> Option<f64> {
        match self.next(&['+', '-', '(']) {
            Some('+') => self.factor(),
            Some('-') => self.factor().map(|value| -value),
            Some(_) => {
                let value = self.sum()?;
                self.next(&[')'])?;
                Some(value)
            }
            None => {
                let end = self
                    .0
                    .find(|character: char| !character.is_ascii_digit() && character != '.')
                    .unwrap_or(self.0.len());
                let (number, rest) = self.0.split_at(end);
                self.0 = rest;
                number.parse().ok()
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{NumberRules, calculate, parse};

    #[test]
    fn steps_keep_decimals_and_limits() {
        let rules = NumberRules {
            min: Some(0.),
            max: Some(1.),
            step: Some(0.1),
            ..Default::default()
        };
        assert_eq!(rules.step(Some(0.2), 1.), 0.3);
        assert_eq!(rules.step(Some(0.25), 1.), 0.3);
        assert_eq!(rules.step(Some(0.25), -1.), 0.2);
        assert_eq!(rules.step(Some(0.5), 10.), 1.);
        assert_eq!(rules.step(None, 1.), 0.1);
        assert_eq!(rules.settle(4.), 1.);

        let free = NumberRules {
            step: Some(0.1),
            free: true,
            maximum_fraction_digits: Some(3),
            ..Default::default()
        };
        assert_eq!(free.step(Some(1.25), 1.), 1.35);
        assert_eq!(free.step(Some(1.25), 0.1), 1.26);
        assert_eq!(free.step(Some(-0.1), 1.), 0.);
        assert_eq!(free.settle(1.23456), 1.235);
    }

    #[test]
    fn the_maximum_is_the_last_step_below_the_limit() {
        let rules = NumberRules {
            min: Some(5.),
            max: Some(23.),
            step: Some(5.),
            ..Default::default()
        };
        assert_eq!(rules.settle(100.), 20.);
        assert_eq!(rules.step(Some(20.), 1.), 20.);
        assert_eq!(rules.step(Some(40.), 1.), 40.);
    }

    #[test]
    fn texts_become_numbers() {
        assert_eq!(parse(" 1,5 "), Some(1.5));
        assert_eq!(parse("−2"), Some(-2.));
        assert_eq!(parse("inf"), None);
        assert_eq!(parse("1 2"), None);
        assert_eq!(calculate("0.1 + 0.2"), Some(0.3));
        assert_eq!(calculate("(2 + 3) × -4 ÷ 8"), Some(-2.5));
        assert_eq!(calculate("960/7"), Some(137.142857142857));
        assert_eq!(calculate("1/0"), None);
        assert_eq!(calculate("2 +"), None);
        assert_eq!(calculate("(2"), None);
        assert_eq!(calculate("12 px"), None);
    }
}
