//! HTTP Route Handlers for Leader and Helper Aggregators.

use crate::config::ServiceConfig;
use crate::error::ServiceError;
use crate::http::{HttpRequest, HttpResponse};
use crate::state::{HelperState, LeaderState};
use crate::collector_service::CollectorService;
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use blindmark_phase_6c::protocol::*;
use serde::Deserialize;
use serde_json::json;
use std::sync::Arc;

#[derive(Debug, Deserialize)]
struct ClientReportBody {
    report_id: String,
    nonce: String,
    public_share: String,
    input_share: String,
}

#[derive(Debug, Deserialize)]
struct VerifierBody {
    report_id: String,
    verifier_share: String,
}

#[derive(Debug, Deserialize)]
struct BroadcastBody {
    report_id: String,
    verifier_message: String,
}

#[derive(Debug, Deserialize)]
struct CollectBody {
    helper_share: String,
    report_count: usize,
}

pub struct RouteHandler {
    config: ServiceConfig,
    leader_state: Option<Arc<LeaderState>>,
    helper_state: Option<Arc<HelperState>>,
}

impl RouteHandler {
    pub fn for_leader(config: ServiceConfig, state: Arc<LeaderState>) -> Self {
        Self {
            config,
            leader_state: Some(state),
            helper_state: None,
        }
    }

    pub fn for_helper(config: ServiceConfig, state: Arc<HelperState>) -> Self {
        Self {
            config,
            leader_state: None,
            helper_state: Some(state),
        }
    }

    pub fn handle(&self, req: &HttpRequest) -> HttpResponse {
        // Enforce maximum payload size bounds before processing
        if req.body.len() > self.config.max_payload_bytes {
            let (status, body) = ServiceError::PayloadTooLarge {
                max_bytes: self.config.max_payload_bytes,
                received_bytes: req.body.len(),
            }
            .to_http_status_and_body();
            return HttpResponse::from_status_and_body(status, body);
        }

        match (req.method.as_str(), req.path.as_str()) {
            ("GET", "/health") => self.handle_health(),
            ("GET", path) if path.starts_with("/tasks/") && path.ends_with("/status") => {
                self.handle_task_status(req, path)
            }
            ("GET", path) if path.starts_with("/tasks/") && path.ends_with("/aggregate") => {
                self.handle_aggregate(req, path)
            }
            ("POST", path) if path.starts_with("/tasks/") && path.ends_with("/collect") => {
                self.handle_collect(req, path)
            }
            ("POST", path) if path.starts_with("/tasks/") && path.ends_with("/helper-verifier") => {
                self.handle_helper_verifier(req, path)
            }
            ("POST", path) if path.starts_with("/tasks/") && path.ends_with("/verify") => {
                self.handle_verifier_broadcast(req, path)
            }
            ("POST", path) if path.starts_with("/tasks/") && path.contains("/reports/") => {
                self.handle_report_ingestion(req, path)
            }
            _ => {
                let (status, body) = ServiceError::NotFound(format!("Route {} not found", req.path))
                    .to_http_status_and_body();
                HttpResponse::from_status_and_body(status, body)
            }
        }
    }

    fn handle_health(&self) -> HttpResponse {
        let role = match self.config.aggregator_id {
            AggregatorId::Leader => "leader",
            AggregatorId::Helper => "helper",
        };
        // Operational log: minimal, zero sensitive key exposure
        let body = format!(
            "{{\"status\":\"healthy\",\"role\":\"{}\",\"aggregator_id\":{}}}",
            role,
            self.config.aggregator_id.index()
        );
        HttpResponse::ok_json(body)
    }

    fn handle_task_status(&self, req: &HttpRequest, path: &str) -> HttpResponse {
        // 1. Task ID Extraction and Validation
        let parts: Vec<&str> = path.split('/').collect();
        let task_id = if parts.len() >= 4 { parts[2] } else { "" };
        if let Err(err) = self.validate_task_id(task_id) {
            let (s, b) = err.to_http_status_and_body();
            return HttpResponse::from_status_and_body(s, b);
        }

        // 2. Authentication Verification
        if let Err(err) = self.verify_auth(req) {
            let (status, body) = err.to_http_status_and_body();
            return HttpResponse::from_status_and_body(status, body);
        }

        let accepted_count = if let Some(ref leader) = self.leader_state {
            leader.aggregator.lock().unwrap().accepted_count()
        } else if let Some(ref helper) = self.helper_state {
            helper.aggregator.lock().unwrap().accepted_count()
        } else {
            0
        };

        let body = format!(
            "{{\"task_id\":\"{}\",\"aggregator_id\":{},\"accepted_count\":{}}}",
            task_id,
            self.config.aggregator_id.index(),
            accepted_count
        );
        HttpResponse::ok_json(body)
    }

    fn handle_report_ingestion(&self, req: &HttpRequest, path: &str) -> HttpResponse {
        // 1. Task ID and Aggregator ID extraction from path: /tasks/{task_id}/reports/{agg_id}
        let parts: Vec<&str> = path.split('/').collect();
        if parts.len() < 5 {
            let (s, b) = ServiceError::BadRequest("Malformed route path format".into()).to_http_status_and_body();
            return HttpResponse::from_status_and_body(s, b);
        }

        let task_id = parts[2];
        if let Err(err) = self.validate_task_id(task_id) {
            let (s, b) = err.to_http_status_and_body();
            return HttpResponse::from_status_and_body(s, b);
        }

        let target_id_str = parts[4];
        let target_id: u8 = match target_id_str.parse() {
            Ok(id) => id,
            Err(_) => {
                let (s, b) = ServiceError::BadRequest("Invalid aggregator target ID in path".into())
                    .to_http_status_and_body();
                return HttpResponse::from_status_and_body(s, b);
            }
        };

        // 2. Strict Aggregator Identity Binding
        let expected_id = self.config.aggregator_id.index() as u8;
        if target_id != expected_id {
            let (s, b) = ServiceError::WrongAggregator {
                expected: expected_id,
                got: target_id,
            }
            .to_http_status_and_body();
            return HttpResponse::from_status_and_body(s, b);
        }

        // 3. Reject empty request bodies
        if req.body.is_empty() {
            let (s, b) = ServiceError::BadRequest("Request body cannot be empty".into())
                .to_http_status_and_body();
            return HttpResponse::from_status_and_body(s, b);
        }

        // Keep the legacy response for non-JSON scaffolding callers. Real clients use
        // the bounded JSON/base64 contract below.
        let report: ClientReportBody = match serde_json::from_slice(&req.body) {
            Ok(report) => report,
            Err(_) => {
                let (status, body) = ServiceError::NotImplemented(format!(
                    "Cryptographic report ingestion is not yet connected for legacy payloads; encoded client-report contract is required for task '{}' at aggregator {}.",
                    task_id, expected_id
                )).to_http_status_and_body();
                return HttpResponse::from_status_and_body(status, body);
            }
        };

        let client_report = match self.decode_client_report(report, expected_id) {
            Ok(report) => report,
            Err(error) => return self.bad_protocol(error),
        };

        if let Some(leader) = &self.leader_state {
            match leader.aggregator.lock().unwrap().handle_client_report(client_report) {
                Ok(()) => HttpResponse::from_status_and_body(202, "{\"status\":\"pending_helper_verification\"}".into()),
                Err(error) => self.bad_protocol(error),
            }
        } else if let Some(helper) = &self.helper_state {
            match helper.aggregator.lock().unwrap().handle_client_report(client_report) {
                Ok(verifier) => HttpResponse::ok_json(format!(
                    "{{\"status\":\"verifier_share_ready\",\"report_id\":\"{}\",\"verifier_share\":\"{}\"}}",
                    verifier.report_id.0,
                    URL_SAFE_NO_PAD.encode(verifier.verifier_share_encoded)
                )),
                Err(error) => self.bad_protocol(error),
            }
        } else {
            self.bad_protocol(ProtocolError::InvalidMessage("service has no aggregator state".into()))
        }
    }

    fn handle_aggregate(&self, req: &HttpRequest, path: &str) -> HttpResponse {
        if let Err(error) = self.verify_auth(req) { let (s, b) = error.to_http_status_and_body(); return HttpResponse::from_status_and_body(s, b); }
        let parts: Vec<&str> = path.split('/').collect();
        if parts.len() != 4 { return self.bad_request("Malformed aggregate route"); }
        if let Err(error) = self.validate_task_id(parts[2]) { let (s, b) = error.to_http_status_and_body(); return HttpResponse::from_status_and_body(s, b); }
        let result = if let Some(leader) = &self.leader_state { leader.aggregator.lock().unwrap().produce_aggregate_share() } else if let Some(helper) = &self.helper_state { helper.aggregator.lock().unwrap().produce_aggregate_share() } else { Err(ProtocolError::InvalidMessage("service has no aggregator state".into())) };
        match result {
            Ok(share) => HttpResponse::ok_json(json!({ "aggregator_id": share.agg_id.index(), "report_count": share.report_count, "aggregate_share": URL_SAFE_NO_PAD.encode(share.aggregate_share_encoded) }).to_string()),
            Err(error) => self.bad_protocol(error),
        }
    }

    fn handle_collect(&self, req: &HttpRequest, path: &str) -> HttpResponse {
        if let Err(error) = self.verify_auth(req) { let (s, b) = error.to_http_status_and_body(); return HttpResponse::from_status_and_body(s, b); }
        let parts: Vec<&str> = path.split('/').collect();
        if parts.len() != 4 { return self.bad_request("Malformed collect route"); }
        if let Err(error) = self.validate_task_id(parts[2]) { let (s, b) = error.to_http_status_and_body(); return HttpResponse::from_status_and_body(s, b); }
        let Some(leader) = &self.leader_state else { return self.bad_request("collect is accepted only by the Leader"); };
        let body: CollectBody = match serde_json::from_slice(&req.body) { Ok(body) => body, Err(_) => return self.bad_request("Body must be JSON collection data") };
        let helper_share = match URL_SAFE_NO_PAD.decode(body.helper_share.as_bytes()) { Ok(bytes) => bytes, Err(_) => return self.bad_request("helper_share is not valid base64url") };
        let leader_share = match leader.aggregator.lock().unwrap().produce_aggregate_share() { Ok(share) => share, Err(error) => return self.bad_protocol(error) };
        if leader_share.report_count != body.report_count { return self.bad_request("report count does not match Leader aggregate"); }
        let collector = match CollectorService::new() { Ok(collector) => collector, Err(error) => return self.bad_protocol(error) };
        match collector.unshard_from_shares(&leader_share.aggregate_share_encoded, &helper_share, body.report_count) {
            Ok(histogram) => HttpResponse::ok_json(json!({ "report_count": body.report_count, "histogram": histogram }).to_string()),
            Err(error) => self.bad_protocol(error),
        }
    }

    fn handle_helper_verifier(&self, req: &HttpRequest, path: &str) -> HttpResponse {
        if let Err(error) = self.verify_auth(req) { let (s, b) = error.to_http_status_and_body(); return HttpResponse::from_status_and_body(s, b); }
        let parts: Vec<&str> = path.split('/').collect();
        if parts.len() != 6 { return self.bad_request("Malformed helper-verifier route"); }
        if let Err(error) = self.validate_task_id(parts[2]) { let (s, b) = error.to_http_status_and_body(); return HttpResponse::from_status_and_body(s, b); }
        let body: VerifierBody = match serde_json::from_slice(&req.body) { Ok(body) => body, Err(_) => return self.bad_request("Body must be JSON verifier-share data") };
        if body.report_id != parts[4] { return self.bad_request("Report ID in path and body do not match"); }
        let encoded = match URL_SAFE_NO_PAD.decode(body.verifier_share.as_bytes()) { Ok(bytes) => bytes, Err(_) => return self.bad_request("verifier_share is not valid base64url") };
        let message = VerifierShareMessage { report_id: ReportId(body.report_id), agg_id: AggregatorId::Helper, verifier_share_encoded: encoded };
        let Some(leader) = &self.leader_state else { return self.bad_request("helper-verifier is accepted only by the Leader"); };
        match leader.aggregator.lock().unwrap().handle_helper_verifier_share(message) {
            Ok(broadcast) => HttpResponse::ok_json(format!("{{\"status\":\"leader_verified\",\"report_id\":\"{}\",\"verifier_message\":\"{}\"}}", broadcast.report_id.0, URL_SAFE_NO_PAD.encode(broadcast.verifier_message_encoded))),
            Err(error) => self.bad_protocol(error),
        }
    }

    fn handle_verifier_broadcast(&self, req: &HttpRequest, path: &str) -> HttpResponse {
        if let Err(error) = self.verify_auth(req) { let (s, b) = error.to_http_status_and_body(); return HttpResponse::from_status_and_body(s, b); }
        let parts: Vec<&str> = path.split('/').collect();
        if parts.len() != 6 { return self.bad_request("Malformed verify route"); }
        if let Err(error) = self.validate_task_id(parts[2]) { let (s, b) = error.to_http_status_and_body(); return HttpResponse::from_status_and_body(s, b); }
        let body: BroadcastBody = match serde_json::from_slice(&req.body) { Ok(body) => body, Err(_) => return self.bad_request("Body must be JSON verifier-message data") };
        if body.report_id != parts[4] { return self.bad_request("Report ID in path and body do not match"); }
        let encoded = match URL_SAFE_NO_PAD.decode(body.verifier_message.as_bytes()) { Ok(bytes) => bytes, Err(_) => return self.bad_request("verifier_message is not valid base64url") };
        let message = VerifierMessageBroadcast { report_id: ReportId(body.report_id), verifier_message_encoded: encoded };
        let Some(helper) = &self.helper_state else { return self.bad_request("verify is accepted only by the Helper"); };
        match helper.aggregator.lock().unwrap().handle_verifier_message(message) {
            Ok(()) => HttpResponse::ok_json("{\"status\":\"accepted\"}".into()),
            Err(error) => self.bad_protocol(error),
        }
    }

    fn decode_client_report(&self, body: ClientReportBody, expected_id: u8) -> Result<ClientReport, ProtocolError> {
        if body.report_id.is_empty() || body.report_id.len() > 128 || !body.report_id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_') { return Err(ProtocolError::InvalidMessage("invalid report_id".into())); }
        let nonce = URL_SAFE_NO_PAD.decode(body.nonce.as_bytes()).map_err(|_| ProtocolError::InvalidMessage("nonce is not valid base64url".into()))?;
        if nonce.len() != NONCE_SIZE { return Err(ProtocolError::InvalidMessage("nonce must be 16 bytes".into())); }
        let mut nonce_bytes = [0u8; NONCE_SIZE]; nonce_bytes.copy_from_slice(&nonce);
        let public_share_encoded = URL_SAFE_NO_PAD.decode(body.public_share.as_bytes()).map_err(|_| ProtocolError::InvalidMessage("public_share is not valid base64url".into()))?;
        let input_share_encoded = URL_SAFE_NO_PAD.decode(body.input_share.as_bytes()).map_err(|_| ProtocolError::InvalidMessage("input_share is not valid base64url".into()))?;
        let target = match expected_id { 0 => AggregatorId::Leader, 1 => AggregatorId::Helper, _ => return Err(ProtocolError::InvalidMessage("invalid aggregator id".into())) };
        Ok(ClientReport { report_id: ReportId(body.report_id), target, nonce: nonce_bytes, public_share_encoded, input_share_encoded })
    }

    fn bad_request(&self, message: &str) -> HttpResponse { let (s, b) = ServiceError::BadRequest(message.into()).to_http_status_and_body(); HttpResponse::from_status_and_body(s, b) }
    fn bad_protocol(&self, error: ProtocolError) -> HttpResponse { let (s, b) = ServiceError::BadRequest(error.to_string()).to_http_status_and_body(); HttpResponse::from_status_and_body(s, b) }

    fn validate_task_id(&self, task_id: &str) -> Result<(), ServiceError> {
        if task_id.is_empty() {
            return Err(ServiceError::InvalidTaskId("Task ID cannot be empty".into()));
        }
        if task_id.len() > 64 {
            return Err(ServiceError::InvalidTaskId("Task ID exceeds 64 characters limit".into()));
        }
        // Task ID must contain only alphanumeric, hyphen, or underscore characters
        if !task_id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
            return Err(ServiceError::InvalidTaskId(
                "Task ID must contain only ASCII alphanumeric characters, hyphens, or underscores".into(),
            ));
        }
        Ok(())
    }

    fn verify_auth(&self, req: &HttpRequest) -> Result<(), ServiceError> {
        let auth_hdr = req.headers.get("x-service-key").or_else(|| req.headers.get("authorization"));
        match auth_hdr {
            Some(key) if key == &self.config.auth_key || key == &format!("Bearer {}", self.config.auth_key) => Ok(()),
            _ => Err(ServiceError::Unauthorized("Invalid or missing X-Service-Key credential".into())),
        }
    }
}
