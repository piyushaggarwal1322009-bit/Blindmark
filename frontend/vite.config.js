import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const serviceKey = env.AGGREGATOR_SERVICE_KEY || 'dev-aggregator-secret-key-blindmark';
  const proxy = (target) => ({ target, changeOrigin: true, rewrite: (path) => path.replace(/^\/(leader|helper)/, ''), headers: { 'X-Service-Key': serviceKey } });
  return { plugins: [react()], server: { proxy: { '/leader': proxy('http://127.0.0.1:8001'), '/helper': proxy('http://127.0.0.1:8002') } } };
});
