import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';

// A static Amplify Gen 3 site cannot set response headers, so the policy ships in
// the page. "connect-src 'self'" makes the browser itself refuse to send anything
// to another website. The dev server needs inline scripts, so it applies to builds.
const policy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'"
].join('; ');

const securityPolicy: Plugin = {
  name: 'keep-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
    { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' }
  ]
};

const proxy = { '/api': 'http://127.0.0.1:4174' };

export default defineConfig({
  plugins: [react(), securityPolicy],
  server: { proxy },
  preview: { proxy },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    exclude: ['tests/e2e/**'],
    css: false,
    coverage: { reporter: ['text'] }
  }
});
