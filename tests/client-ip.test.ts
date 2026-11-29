import { test } from 'node:test';
import assert from 'node:assert/strict';

import { clientIp, isCloudflareIp, isIp } from '../src/lib/client-ip';

const h = (o: Record<string, string>) => new Headers(o);

test('Cloudflare ranges (v4 and v6)', () => {
  assert.equal(isCloudflareIp('172.68.10.20'), true); // 172.64.0.0/13
  assert.equal(isCloudflareIp('104.23.255.1'), true); // 104.16.0.0/13
  assert.equal(isCloudflareIp('162.159.0.1'), true); // 162.158.0.0/15
  assert.equal(isCloudflareIp('203.0.113.5'), false);
  assert.equal(isCloudflareIp('172.72.0.1'), false); // just outside /13
  assert.equal(isCloudflareIp('2a06:98c7::1'), true); // 2a06:98c0::/29
  assert.equal(isCloudflareIp('2606:4700:10::6816:1'), true);
  assert.equal(isCloudflareIp('2001:db8::1'), false);
});

test('ip validation', () => {
  assert.equal(isIp('85.105.1.2'), true);
  assert.equal(isIp('2a02:e0:1::5'), true);
  assert.equal(isIp('::1'), true);
  assert.equal(isIp('999.1.1.1'), false);
  assert.equal(isIp('not-an-ip'), false);
  assert.equal(isIp('1.2.3'), false);
});

test('behind Cloudflare: the visitor IP comes from cf-connecting-ip', () => {
  assert.equal(clientIp(h({ 'x-forwarded-for': '172.68.10.20', 'cf-connecting-ip': '85.105.1.2' })), '85.105.1.2');
  assert.equal(
    clientIp(h({ 'x-forwarded-for': '2a06:98c7::1', 'cf-connecting-ip': '2a02:e0:1::5' })),
    '2a02:e0:1::5',
  );
});

test('forged cf-connecting-ip from a non-Cloudflare sender is ignored', () => {
  assert.equal(clientIp(h({ 'x-forwarded-for': '203.0.113.5', 'cf-connecting-ip': '1.1.1.1' })), '203.0.113.5');
});

test('garbage cf-connecting-ip is ignored', () => {
  assert.equal(clientIp(h({ 'x-forwarded-for': '172.68.10.20', 'cf-connecting-ip': 'x<script>' })), '172.68.10.20');
});

test('fallbacks: x-forwarded-for list, x-real-ip, unknown', () => {
  assert.equal(clientIp(h({ 'x-forwarded-for': '203.0.113.5, 10.0.0.1' })), '203.0.113.5');
  assert.equal(clientIp(h({ 'x-real-ip': '203.0.113.9' })), '203.0.113.9');
  assert.equal(clientIp(h({})), 'unknown');
});
