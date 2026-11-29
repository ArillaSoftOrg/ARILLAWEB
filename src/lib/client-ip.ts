/**
 * Visitor IP behind Cloudflare -> Vercel.
 *
 * arillasoft.com is proxied by Cloudflare. Vercel overwrites `x-forwarded-for` with the address
 * that connected to it, which for proxied traffic is a Cloudflare edge, not the visitor. Cloudflare
 * puts the real visitor address in `cf-connecting-ip`.
 *
 * `cf-connecting-ip` is trusted ONLY when the connecting address is inside Cloudflare's published
 * ranges. A request sent straight to the Vercel deployment URL could carry a forged
 * `cf-connecting-ip`, but its `x-forwarded-for` is then the sender's own (non-Cloudflare) address,
 * so the forged header is ignored.
 *
 * Ranges: https://www.cloudflare.com/ips-v4 and https://www.cloudflare.com/ips-v6.
 * No Next.js imports, so it can be unit-tested directly.
 */

export const CLOUDFLARE_IPV4: readonly string[] = [
  '173.245.48.0/20',
  '103.21.244.0/22',
  '103.22.200.0/22',
  '103.31.4.0/22',
  '141.101.64.0/18',
  '108.162.192.0/18',
  '190.93.240.0/20',
  '188.114.96.0/20',
  '197.234.240.0/22',
  '198.41.128.0/17',
  '162.158.0.0/15',
  '104.16.0.0/13',
  '104.24.0.0/14',
  '172.64.0.0/13',
  '131.0.72.0/22',
];

export const CLOUDFLARE_IPV6: readonly string[] = [
  '2400:cb00::/32',
  '2606:4700::/32',
  '2803:f800::/32',
  '2405:b500::/32',
  '2405:8100::/32',
  '2a06:98c0::/29',
  '2c0f:f248::/32',
];

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const v = Number(p);
    if (v > 255) return null;
    n = n * 256 + v;
  }
  return n;
}

function ipv6ToBigInt(ip: string): bigint | null {
  if (!/^[0-9a-f:]+$/i.test(ip) || !ip.includes(':')) return null;
  const halves = ip.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - head.length - tail.length;
  if (halves.length === 1 ? head.length !== 8 : missing < 1) return null;
  const groups = [...head, ...Array(halves.length === 2 ? missing : 0).fill('0'), ...tail];
  let n = BigInt(0);
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/i.test(g)) return null;
    n = (n << BigInt(16)) + BigInt(parseInt(g, 16));
  }
  return n;
}

function inCidr(ip: string, cidr: string): boolean {
  const [base, bitsRaw] = cidr.split('/');
  const bits = Number(bitsRaw);
  if (base.includes(':')) {
    const a = ipv6ToBigInt(ip);
    const b = ipv6ToBigInt(base);
    if (a === null || b === null) return false;
    const shift = BigInt(128 - bits);
    return a >> shift === b >> shift;
  }
  const a = ipv4ToInt(ip);
  const b = ipv4ToInt(base);
  if (a === null || b === null) return false;
  const div = 2 ** (32 - bits);
  return Math.floor(a / div) === Math.floor(b / div);
}

export function isIp(value: string): boolean {
  return ipv4ToInt(value) !== null || ipv6ToBigInt(value) !== null;
}

export function isCloudflareIp(ip: string): boolean {
  const ranges = ip.includes(':') ? CLOUDFLARE_IPV6 : CLOUDFLARE_IPV4;
  return ranges.some((r) => inCidr(ip, r));
}

/** Best-effort visitor IP. See the file comment for when `cf-connecting-ip` is trusted. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0].trim() || headers.get('x-real-ip')?.trim() || '';
  const cf = headers.get('cf-connecting-ip')?.trim() || '';
  if (cf && forwarded && isCloudflareIp(forwarded) && isIp(cf)) return cf;
  return forwarded || 'unknown';
}
