import assert from "node:assert/strict";
import http from "node:http";
import { spawnSync } from "node:child_process";
import {
  SAMPLE_BROKEN_AFFILIATE_HTML,
  SAMPLE_COMPLIANT_AFFILIATE_HTML,
  assertSafePublicUrl,
  auditHtmlLinks,
  calculateLeakageTco,
  hardenAffiliateSetup,
  isPrivateIp,
  probeLiveUrl,
} from "../src/linkEngine.js";
import { buildZipBuffer, evaluateTransferReceipt, signKitToken, verifyKitToken } from "../src/txVerifier.js";
import { routeRequest } from "../src/router.js";
import { EVM_PAYMENT_CHAINS, LINKGUARD_GUIDES, PAY_TO_ADDRESS } from "../src/config.js";

// 1. SSRF checks
assert.equal(isPrivateIp("127.0.0.1"), true);
assert.equal(isPrivateIp("169.254.169.254"), true);
assert.equal(isPrivateIp("10.0.0.5"), true);
assert.equal(isPrivateIp("8.8.8.8"), false);
assert.equal((await assertSafePublicUrl("http://127.0.0.1/admin")).ok, false);
assert.equal((await assertSafePublicUrl("http://localhost:3000/")).ok, false);
assert.equal((await assertSafePublicUrl("ftp://example.com/file")).ok, false);

// 2. Live multi-hop redirect & silent ?ref= stripping probe (mocked DNS + fetch)
const mockDns = async () => [{ address: "93.184.216.34", family: 4 }];
const mockFetch = async (url) => {
  if (url.startsWith("http://partner.example.com/go")) {
    return new Response("", {
      status: 301,
      headers: { location: "https://partner.example.com/go?ref=indie42&utm_source=hn" },
    });
  }
  if (url.startsWith("https://partner.example.com/go")) {
    return new Response("", {
      status: 301,
      headers: { location: "https://partner.example.com/pricing" },
    });
  }
  return new Response("<html><head></head><body>Pricing</body></html>", {
    status: 200,
    headers: { "content-type": "text/html" },
  });
};

const stripAudit = await probeLiveUrl("http://partner.example.com/go?ref=indie42&utm_source=hn", {
  dnsLookupFn: mockDns,
  fetchFn: mockFetch,
});
assert.equal(stripAudit.ok, true);
assert.equal(stripAudit.verdict, "BLOCK");
assert.deepEqual(stripAudit.strippedAffiliateParams, ["ref"]);
assert.deepEqual(stripAudit.strippedUtmParams, ["utm_source"]);
assert.ok(stripAudit.findings.some((f) => f.ruleId === "LG-02"));
assert.ok(stripAudit.findings.some((f) => f.ruleId === "LG-03"));
assert.ok(stripAudit.findings.some((f) => f.ruleId === "LG-04"));

// 3. HTML audit & hardening & TCO
const badHtml = auditHtmlLinks({ html: SAMPLE_BROKEN_AFFILIATE_HTML, pageUrl: "https://site.example/post" });
assert.equal(badHtml.verdict, "BLOCK");
assert.ok(badHtml.findings.some((f) => f.ruleId === "LG-07"));
assert.ok(badHtml.findings.some((f) => f.ruleId === "LG-08"));
assert.ok(badHtml.findings.some((f) => f.ruleId === "LG-10"));

const goodHtml = auditHtmlLinks({ html: SAMPLE_COMPLIANT_AFFILIATE_HTML, pageUrl: "https://site.example/post" });
assert.equal(goodHtml.verdict, "PASS");
assert.equal(goodHtml.healthScore, 100);

const hardened = hardenAffiliateSetup({ targetUrl: "https://merchant.example/?ref=abc", slug: "deal" });
assert.ok(hardened.workerJs.includes("searchParams"));
assert.ok(hardened.nginxConf.includes("$request_uri"));
assert.ok(hardened.ftcHtmlBlock.includes('rel="sponsored'));

const tco = calculateLeakageTco({ monthlyClicks: 50000, deadLinkPct: 5, strippedRefPct: 10, avgCommissionUsd: 30 });
assert.ok(tco.monthlyRevenueLostUsd > 100);

// 4. ZIP builder + HMAC + 4-chain ERC-20 receipt verification
const zip = buildZipBuffer();
assert.equal(zip.readUInt32LE(0), 0x04034b50);
const token = signKitToken({ txHash: "0x" + "a".repeat(64), chain: "base", symbol: "USDC", amountUsd: 19 });
assert.equal(verifyKitToken(token).valid, true);

const paddedTo = `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`;
const mockReceipt = {
  status: "0x1",
  logs: [
    {
      address: EVM_PAYMENT_CHAINS.arbitrum.tokens.USDT,
      topics: ["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef", paddedTo, paddedTo],
      data: "0x" + (19000000).toString(16),
    },
  ],
};
assert.equal(evaluateTransferReceipt(mockReceipt, EVM_PAYMENT_CHAINS.arbitrum, 19).verified, true);

// 5. HTTP router + x402 402-first + MCP
const server = http.createServer((req, res) => routeRequest(req, res, { dnsLookupFn: mockDns, fetchFn: mockFetch }));
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

const homeRes = await fetch(`http://127.0.0.1:${port}/`);
assert.equal(homeRes.status, 200);
const homeHtml = await homeRes.text();
assert.ok(homeHtml.includes("dashboard.psyverse.fun/tracker.js"));

const probe402 = await fetch(`http://127.0.0.1:${port}/api/link/probe`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ sample: true }),
});
assert.equal(probe402.status, 402);
assert.ok(probe402.headers.get("payment-required"));

const guideRes = await fetch(`http://127.0.0.1:${port}/guides/${LINKGUARD_GUIDES[0].slug}`);
assert.equal(guideRes.status, 200);

const mcpList = await fetch(`http://127.0.0.1:${port}/mcp`, {
  method: "POST",
  headers: { "content-type": "application/json", "accept": "application/json, text/event-stream" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
});
const mcpData = await mcpList.json();
assert.equal(mcpData.result.tools.length, 5);
assert.ok(mcpData.result.tools.every((t) => t.annotations?.readOnlyHint === true));

server.closeAllConnections();
server.close();

// 6. CLI smoke test
const cliOut = spawnSync("node", ["bin/cli.mjs", "--tco", "--clicks", "40000"], { encoding: "utf8" });
assert.equal(cliOut.status, 0);
assert.ok(cliOut.stdout.includes("monthlyRevenueLostUsd"));

console.log("LinkGuard x402 verification passed all checks!");
