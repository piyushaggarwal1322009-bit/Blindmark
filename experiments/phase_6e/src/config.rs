//! Service configuration module.

use blindmark_phase_6c::protocol::AggregatorId;

/// Maximum payload size allowed for HTTP requests (64 KB).
pub const MAX_PAYLOAD_BYTES: usize = 65536;

/// Development service authorization key.
/// WARNING: Development only. Production requires mutual TLS (mTLS) with client certs.
pub const DEV_SERVICE_KEY: &str = "dev-aggregator-secret-key-blindmark";

fn configured_auth_key() -> String {
    if let Ok(key) = std::env::var("BLINDMARK_AGGREGATOR_API_KEY") {
        return key;
    }
    if matches!(std::env::var("BLINDMARK_ENV").as_deref(), Ok("production") | Ok("staging")) {
        panic!("BLINDMARK_AGGREGATOR_API_KEY is required outside development");
    }
    DEV_SERVICE_KEY.into()
}

fn configured_host() -> String {
    std::env::var("BLINDMARK_BIND_HOST").unwrap_or_else(|_| "127.0.0.1".into())
}

#[derive(Debug, Clone)]
pub struct ServiceConfig {
    pub host: String,
    pub port: u16,
    pub aggregator_id: AggregatorId,
    pub max_payload_bytes: usize,
    pub auth_key: String,
}

impl ServiceConfig {
    pub fn default_leader() -> Self {
        Self {
            host: configured_host(),
            port: 8001,
            aggregator_id: AggregatorId::Leader,
            max_payload_bytes: MAX_PAYLOAD_BYTES,
            auth_key: configured_auth_key(),
        }
    }

    pub fn default_helper() -> Self {
        Self {
            host: configured_host(),
            port: 8002,
            aggregator_id: AggregatorId::Helper,
            max_payload_bytes: MAX_PAYLOAD_BYTES,
            auth_key: configured_auth_key(),
        }
    }
}

