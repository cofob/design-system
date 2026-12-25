use crate::types::{Hour, Service};

/// The requests and errors of several hours.
#[derive(Clone, Copy, Default)]
pub struct Total {
    pub requests: u64,
    pub errors: u64,
}

impl Total {
    pub fn error_rate(self) -> f64 {
        if self.requests == 0 {
            0.
        } else {
            self.errors as f64 / self.requests as f64
        }
    }
}

impl<'a> FromIterator<&'a Hour> for Total {
    fn from_iter<T: IntoIterator<Item = &'a Hour>>(hours: T) -> Self {
        hours.into_iter().fold(Self::default(), |sum, hour| Self {
            requests: sum.requests + u64::from(hour.requests),
            errors: sum.errors + u64::from(hour.errors),
        })
    }
}

/// The last hours of a longer time.
pub fn last(hours: &[Hour], count: usize) -> &[Hour] {
    &hours[hours.len().saturating_sub(count)..]
}

/// Adds the hours of all services. All services have the same hours.
pub fn sum_hours(services: &[Service]) -> Vec<Hour> {
    let Some((first, others)) = services.split_first() else {
        return Vec::new();
    };
    let mut hours = first.hours.clone();
    for service in others {
        for (sum, hour) in hours.iter_mut().zip(&service.hours) {
            sum.requests += hour.requests;
            sum.errors += hour.errors;
        }
    }
    hours
}

pub fn requests_per_day(service: &Service) -> u64 {
    last(&service.hours, 24).iter().collect::<Total>().requests
}
