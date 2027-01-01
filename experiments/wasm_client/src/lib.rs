use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use blindmark_phase_6c::client::HistogramClient;
use serde_json::json;
use wasm_bindgen::prelude::*;

fn encoded(bytes: &[u8]) -> String {
    URL_SAFE_NO_PAD.encode(bytes)
}

#[wasm_bindgen]
pub fn shard_measurement(bucket_index: u32) -> Result<JsValue, JsValue> {
    let client = HistogramClient::new().map_err(|error| JsValue::from_str(&error.to_string()))?;
    let (leader, helper) = client
        .generate_reports(bucket_index as usize)
        .map_err(|error| JsValue::from_str(&error.to_string()))?;

    let report = json!({
        "report_id": leader.report_id.0,
        "nonce": encoded(&leader.nonce),
        "public_share": encoded(&leader.public_share_encoded),
        "leader_input_share": encoded(&leader.input_share_encoded),
        "helper_input_share": encoded(&helper.input_share_encoded),
    });

    JsValue::from_serde(&report).map_err(|error| JsValue::from_str(&error.to_string()))
}
