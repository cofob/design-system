//! Recordings are WAV files with one channel and 16 bits.

const HEADER: usize = 44;

pub fn encode(samples: &[f32], rate: u32) -> Vec<u8> {
    let length = u32::try_from(samples.len() * 2).unwrap_or(u32::MAX);
    let mut bytes = Vec::with_capacity(HEADER + samples.len() * 2);
    bytes.extend(b"RIFF");
    bytes.extend((length.saturating_add(36)).to_le_bytes());
    bytes.extend(b"WAVEfmt ");
    bytes.extend(16_u32.to_le_bytes());
    bytes.extend(1_u16.to_le_bytes());
    bytes.extend(1_u16.to_le_bytes());
    bytes.extend(rate.to_le_bytes());
    bytes.extend((rate * 2).to_le_bytes());
    bytes.extend(2_u16.to_le_bytes());
    bytes.extend(16_u16.to_le_bytes());
    bytes.extend(b"data");
    bytes.extend(length.to_le_bytes());
    for sample in samples {
        let value = (sample.clamp(-1., 1.) * f32::from(i16::MAX)) as i16;
        bytes.extend(value.to_le_bytes());
    }
    bytes
}

/// Reads a file that [`encode`] made: the samples and their rate.
pub fn decode(bytes: &[u8]) -> Option<(Vec<f32>, u32)> {
    let rate = u32::from_le_bytes(bytes.get(24..28)?.try_into().ok()?);
    let (samples, _) = bytes.get(HEADER..)?.as_chunks();
    let samples = samples
        .iter()
        .map(|sample| f32::from(i16::from_le_bytes(*sample)) / f32::from(i16::MAX));
    (rate > 0).then(|| (samples.collect(), rate))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_recording_stays_the_same() {
        let samples = [0., 0.5, -1., 1.];
        let (read, rate) = decode(&encode(&samples, 16_000)).unwrap();
        assert_eq!(rate, 16_000);
        for (left, right) in samples.iter().zip(read) {
            assert!((left - right).abs() < 0.001);
        }
        assert!(decode(b"RIFF").is_none());
    }
}
