//! Phase 0 benchmark workload for the Wasm boundary.
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn sum_squares(iterations: u32) -> f64 {
    let mut sum = 0.0;
    for value in 1..=iterations {
        let value = f64::from(value);
        sum += value * value;
    }
    sum
}

#[cfg(test)]
mod tests {
    use super::sum_squares;

    #[test]
    fn evaluates_small_reference_workload() {
        // 1 + 4 + 9 + 16 + 25 = 55.
        assert_eq!(sum_squares(5), 55.0);
        assert_eq!(sum_squares(0), 0.0);
    }
}
