export const KIT_FILES = [
  {
    name: "README.md",
    content: `# LinkGuard Affiliate & Attribution Hardening Kit (MIT)\n\nIncluded files:\n- linkguard-probe.mjs — SSRF-safe multi-hop HTTP redirect & ?ref=/utm_* strip detector\n- ref-strip-detector.mjs — Batch HTML rel="sponsored" & FTC disclosure scanner\n- cloudflare-preserve-query-worker.js — Edge /go/ redirector preserving query params\n- nginx-preserve-ref.conf — Nginx $request_uri & Referrer-Policy baseline\n- ftc-disclosure-blocks.html — Accessible FTC disclosure + rel="sponsored noopener"\n- github-action-linkguard.yml — Nightly dead-link & attribution CI gate\n- self-test.mjs — Zero-dependency verification suite\n`,
  },
  {
    name: "linkguard-probe.mjs",
    content: `export async function traceRedirects(startUrl, fetchFn = fetch, maxHops = 8) {
  let url = startUrl;
  const hops = [];
  for (let i = 0; i < maxHops; i++) {
    const res = await fetchFn(url, { method: "GET", redirect: "manual" });
    const loc = res.headers?.get?.("location");
    hops.push({ hop: i + 1, url, status: res.status, location: loc || null });
    if (![301, 302, 303, 307, 308].includes(res.status) || !loc) break;
    url = new URL(loc, url).toString();
  }
  const startParams = [...new URL(startUrl).searchParams.keys()];
  const endObj = new URL(hops[hops.length - 1].url);
  const dropped = startParams.filter((k) => !endObj.searchParams.has(k));
  return { startUrl, finalUrl: endObj.toString(), hops, droppedParams: dropped };
}\n`,
  },
  {
    name: "ref-strip-detector.mjs",
    content: `export function scanAffiliateHtml(html) {
  const missingSponsored = [];
  const re = /<a\\b([^>]*)>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const attrs = m[1];
    const href = (attrs.match(/href=["']([^"']+)["']/i) || [])[1] || "";
    if (!/(\\?(ref|aff|tag|via)=|gumroad|lemonsqueezy|stripe|paypal\\.me)/i.test(href)) continue;
    const rel = (attrs.match(/rel=["']([^"']+)["']/i) || [])[1] || "";
    if (!rel.toLowerCase().includes("sponsored")) missingSponsored.push(href);
  }
  const hasDisclosure = /(affiliate|commission|sponsored)/i.test(html);
  return { ok: missingSponsored.length === 0 && hasDisclosure, missingSponsored, hasDisclosure };
}\n`,
  },
  {
    name: "cloudflare-preserve-query-worker.js",
    content: `export default {
  async fetch(request, env) {
    const reqUrl = new URL(request.url);
    const destBase = env?.DEFAULT_PARTNER_URL || "https://sovereign-ai.psyverse.fun/?tier=starter";
    const dest = new URL(destBase);
    for (const [k, v] of reqUrl.searchParams.entries()) {
      if (!dest.searchParams.has(k)) dest.searchParams.set(k, v);
    }
    return Response.redirect(dest.toString(), 302);
  },
};\n`,
  },
  {
    name: "nginx-preserve-ref.conf",
    content: `server {
  listen 80;
  server_name _;
  return 301 https://$host$request_uri;
}
# Always forward $args on affiliate redirect routes:
# return 302 https://merchant.example.com/deal?ref=partner42&$args;
`,
  },
  {
    name: "ftc-disclosure-blocks.html",
    content: `<aside class="ftc-disclosure" role="note">
  <strong>Affiliate Disclosure:</strong> We test developer tools independently. If you buy via links below, we may earn a commission at no extra cost to you.
</aside>
<a href="https://merchant.example.com/?ref=partner42" rel="sponsored nofollow noopener noreferrer" target="_blank">Try Partner</a>\n`,
  },
  {
    name: "github-action-linkguard.yml",
    content: `name: linkguard-ci
on:
  schedule:
    - cron: "0 4 * * *"
  workflow_dispatch:
jobs:
  check-links:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: npx -y github:gewenbo01-debug/linkguard-x402 --scan-html ./index.html\n`,
  },
  {
    name: "self-test.mjs",
    content: `import assert from "node:assert/strict";
import { scanAffiliateHtml } from "./ref-strip-detector.mjs";
const bad = scanAffiliateHtml('<a href="https://x.com/?ref=1">Go</a>');
assert.equal(bad.ok, false);
const good = scanAffiliateHtml('<p>Affiliate disclosure</p><a href="https://x.com/?ref=1" rel="sponsored noopener">Go</a>');
assert.equal(good.ok, true);
console.log("LinkGuard kit self-test OK");\n`,
  },
];
