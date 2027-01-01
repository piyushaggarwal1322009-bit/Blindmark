use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use blindmark_phase_6c::client::HistogramClient;
use blindmark_phase_6e::config::{ServiceConfig, DEV_SERVICE_KEY};
use blindmark_phase_6e::http::{HttpRequest, HttpResponse};
use blindmark_phase_6e::routes::RouteHandler;
use blindmark_phase_6e::state::{HelperState, LeaderState};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::Arc;

fn request(path: String, body: Value) -> HttpRequest {
    let mut headers = HashMap::new();
    headers.insert("x-service-key".into(), DEV_SERVICE_KEY.into());
    HttpRequest { method: "POST".into(), path, headers, body: serde_json::to_vec(&body).unwrap() }
}

fn body(response: HttpResponse) -> Value {
    serde_json::from_slice(&response.body).unwrap()
}

#[test]
fn encoded_client_report_completes_leader_helper_exchange() {
    let verify_key = [7u8; 32];
    let leader = RouteHandler::for_leader(ServiceConfig::default_leader(), Arc::new(LeaderState::new(verify_key).unwrap()));
    let helper = RouteHandler::for_helper(ServiceConfig::default_helper(), Arc::new(HelperState::new(verify_key).unwrap()));
    let (leader_report, helper_report) = HistogramClient::new().unwrap().generate_reports(4).unwrap();
    let task = "task-integration";
    let report_id = leader_report.report_id.0.clone();
    let report = |input_share: &[u8]| json!({
        "report_id": report_id,
        "nonce": URL_SAFE_NO_PAD.encode(leader_report.nonce),
        "public_share": URL_SAFE_NO_PAD.encode(&leader_report.public_share_encoded),
        "input_share": URL_SAFE_NO_PAD.encode(input_share),
    });

    let helper_response = helper.handle(&request(format!("/tasks/{task}/reports/1"), report(&helper_report.input_share_encoded)));
    assert_eq!(helper_response.status, 200);
    let helper_body = body(helper_response);
    assert_eq!(helper_body["status"], "verifier_share_ready");

    let leader_response = leader.handle(&request(format!("/tasks/{task}/reports/0"), report(&leader_report.input_share_encoded)));
    assert_eq!(leader_response.status, 202);

    let verifier_response = leader.handle(&request(
        format!("/tasks/{task}/reports/{report_id}/helper-verifier"),
        json!({ "report_id": report_id, "verifier_share": helper_body["verifier_share"] }),
    ));
    assert_eq!(verifier_response.status, 200);
    let verifier_body = body(verifier_response);
    assert_eq!(verifier_body["status"], "leader_verified");

    let final_response = helper.handle(&request(
        format!("/tasks/{task}/reports/{report_id}/verify"),
        json!({ "report_id": report_id, "verifier_message": verifier_body["verifier_message"] }),
    ));
    assert_eq!(final_response.status, 200);
    assert_eq!(body(final_response)["status"], "accepted");
}

#[test]
fn malformed_encoded_report_is_rejected() {
    let helper = RouteHandler::for_helper(ServiceConfig::default_helper(), Arc::new(HelperState::new([9u8; 32]).unwrap()));
    let response = helper.handle(&request(
        "/tasks/task-integration/reports/1".into(),
        json!({ "report_id": "report-x", "nonce": "bad", "public_share": "bad", "input_share": "bad" }),
    ));
    assert_eq!(response.status, 400);
}
