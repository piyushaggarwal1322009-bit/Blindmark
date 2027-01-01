import init, { shard_measurement } from './wasm/blindmark_wasm_client.js';

let ready;

export async function createPrivateShares(bucketIndex) {
  ready ||= init();
  await ready;
  return shard_measurement(bucketIndex);
}
