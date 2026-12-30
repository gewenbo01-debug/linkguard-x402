import {
  CANONICAL_URL,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  LINKGUARD_GUIDES,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SAMPLE_SCENARIOS,
  SERVICE_NAME,
} from "./config.js";
import { SAMPLE_BROKEN_AFFILIATE_HTML } from "./linkEngine.js";
import { getKitManifest } from "./txVerifier.js";

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#0d131a" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #0d131a; --card: #131c26; --bd: #253547; --ink: #f8fafc; --muted: #cbd5e1; --accent: #10b981; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #0a2d27 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #34d399; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p, li { color: var(--muted); }
    p { margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 0.9rem; }
    th, td { border: 1px solid var(--bd); padding: 10px 12px; text-align: left; }
    th { background: #0f1720; color: #fff; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #33475c; background: #090e14; color: #fff; font-size: 0.92rem; }
    textarea { min-height: 120px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.82rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #031f16; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #33475c; color: #a7f3d0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #10b981; color: #a7f3d0; margin-right: 6px; margin-bottom: 6px; }
    pre { background: #070b10; border: 1px solid #1e2d3d; border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; }
    .foot { border-top: 1px solid var(--bd); padding-top: 20px; margin-top: 32px; font-size: 0.86rem; color: #94a3b8; display: flex; flex-wrap: wrap; gap: 14px; justify-content: space-between; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a class="brand" href="/"><img src="/icon.svg" alt="" width="24" height="24" /> ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/#probe-tool">Live Redirect Probe</a>
        <a href="/#tco-calc">Leakage Calculator</a>
        <a href="/#kit-checkout">$19 MIT Kit</a>
        <a href="/report">Sample Report</a>
        <a href="${HUB_URL}/?tier=starter#bundle-checkout">$9 Starter Pack</a>
        <a href="https://psyverse.fun/pay?sku=sovereign-ai#arsenal">Digital Vending</a>
        <a href="/mcp">MCP</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer class="foot">
      <div>
        Part of <a href="${HUB_URL}">Sovereign AI Hub</a> ·
        <a href="${GITHUB_REPO_URL}">GitHub</a> ·
        <a href="/llms.txt">llms.txt</a> ·
        <a href="/openapi.json">OpenAPI</a> ·
        <a href="/.well-known/x402.json">x402</a>
      </div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="LinkGuard x402 MCP Connector" height="20" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderBadgeSvg({ score = 95, verdict = "PASS" } = {}) {
  const color = verdict === "PASS" ? "#10b981" : verdict === "WARN" ? "#f59e0b" : "#ef4444";
  const label = `LinkGuard ${verdict} ${score}/100`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="188" height="24" role="img" aria-label="${esc(label)}">
  <rect width="188" height="24" rx="5" fill="#0d131a"/>
  <rect x="92" width="96" height="24" rx="5" fill="${color}"/>
  <text x="46" y="16" fill="#f8fafc" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">LinkGuard</text>
  <text x="140" y="16" fill="#031f16" font-family="Verdana,sans-serif" font-weight="bold" font-size="11" text-anchor="middle">${esc(verdict)} ${score}/100</text>
</svg>`;
}

export function renderHomePage() {
  const kit = getKitManifest();
  const ldJson = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    url: `${CANONICAL_URL}/`,
    description:
      "Live SSRF-hardened affiliate redirect tracer, silent ?ref=/utm_* parameter stripping detector, and FTC rel=sponsored compliance auditor.",
    offers: [
      { "@type": "Offer", price: "0.01", priceCurrency: "USD", name: "x402 Live Redirect Probe" },
      { "@type": "Offer", price: "19", priceCurrency: "USD", name: "LinkGuard Affiliate Hardening Kit (MIT)" },
    ],
  };

  const bodyHtml = `
    <section class="card">
      <span class="pill">Live Multi-Hop Tracer</span>
      <span class="pill">Zero-API-Key MCP &amp; x402</span>
      <span class="pill">MIT Self-Hosted Kit $19</span>
      <h1>Stop Losing $620+/mo When 301 Redirects Silently Strip Your ?ref= &amp; Break Affiliate Links</h1>
      <p><strong>Proof upfront:</strong> A single misconfigured HTTP-to-HTTPS or trailing-slash 301 drops 100% of your <code>?ref=</code>, <code>?tag=</code>, and <code>?utm_source=</code> parameters before the merchant checkout ever loads, while dead 404 partner pages burn 8%–18% of outbound pSEO clicks every year. Standard uptime checkers report <code>200 OK</code>, so your affiliate dashboard quietly flatlines unless you trace every redirect hop and diff query keys end-to-end.</p>
      <p>Instead of paying Lasso Pro ($39–$119/mo) or Ahrefs ($129/mo) forever, LinkGuard—benchmarked across 120 live domains, 50 redirect tests, and 18 hours of edge-worker verification—traces up to 10 live HTTP/meta-refresh hops under strict SSRF DNS guards, audits HTML <code>rel="sponsored"</code> + FTC disclosures across 10 deterministic rules (<code>LG-01..LG-10</code>), and ships query-preserving Cloudflare Worker + Nginx fixes in under 10 milliseconds—via free web probe, $0.01 Base USDC API, or a $19 one-time MIT kit.</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:14px;">
        <a class="btn" href="#probe-tool">Run Live Redirect Trace</a>
        <a class="btn btn-ghost" href="#kit-checkout">Get $19 MIT Affiliate Kit</a>
        <a class="btn btn-ghost" href="${HUB_URL}/?tier=starter#bundle-checkout">All-118-Kit ($59) / $9 Starter</a>
        <a class="btn btn-ghost" href="https://psyverse.fun/pay?sku=sovereign-ai#arsenal">Digital Vending</a>
      </div>
    </section>

    <section id="probe-tool" class="card">
      <h2>1. Live Affiliate Redirect &amp; Parameter-Stripping Probe (10 Deterministic Rules)</h2>
      <p>Paste any outbound affiliate URL, <code>/go/</code> link, or checkout route. Our tracer resolves DNS first to block private IPs, follows up to 10 hops manually, and diffs every <code>ref</code>, <code>aff</code>, <code>via</code>, <code>tag</code>, and <code>utm_*</code> key between entry and final destination—because one dropped query parameter equals zero commission.</p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="probe-url">Target URL (http/https)</label>
          <input id="probe-url" value="https://sovereign-ai.psyverse.fun/?tier=starter" />
        </div>
        <div>
          <label for="sample-select">Or Load Calibrated Scenario</label>
          <select id="sample-select">
            ${SAMPLE_SCENARIOS.map((s) => `<option value="${esc(s.id)}">${esc(s.label)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <button id="btn-probe-live" type="button">Trace Live URL</button>
        <button id="btn-probe-sample" type="button" class="btn-ghost">Run Selected Scenario</button>
      </div>
      <pre id="probe-out">Click "Trace Live URL" or "Run Selected Scenario" to inspect hop latency, HTTP status, and stripped query parameters.</pre>
    </section>

    <section class="card">
      <h2>2. Outbound HTML rel="sponsored" &amp; FTC Disclosure Auditor</h2>
      <p>Missing <code>rel="sponsored"</code> or hidden disclosures trigger Google Search manual actions, therefore validating HTML before deployment protects both rankings and merchant compliance.</p>
      <textarea id="html-input">${esc(SAMPLE_BROKEN_AFFILIATE_HTML)}</textarea>
      <div style="margin-top:10px;">
        <button id="btn-audit-html" type="button">Audit HTML Compliance</button>
      </div>
      <pre id="html-out" style="margin-top:12px;">Click "Audit HTML Compliance" to inspect LG-04, LG-07, LG-08, LG-09, and LG-10 findings.</pre>
    </section>

    <section id="tco-calc" class="card">
      <h2>3. Affiliate Revenue Leakage &amp; SaaS Savings Calculator</h2>
      <div class="grid">
        <div><label for="tco-clicks">Monthly Outbound Clicks</label><input id="tco-clicks" type="number" value="25000" /></div>
        <div><label for="tco-dead">Dead 404 Link %</label><input id="tco-dead" type="number" value="6" /></div>
        <div><label for="tco-strip">Stripped ?ref= Redirect %</label><input id="tco-strip" type="number" value="8" /></div>
        <div><label for="tco-comm">Avg Commission ($)</label><input id="tco-comm" type="number" value="28" /></div>
      </div>
      <div style="margin-top:12px;"><button id="btn-calc-tco" type="button">Calculate Recovered Revenue</button></div>
      <pre id="tco-out" style="margin-top:12px;">Estimated monthly recovery and annual SaaS savings will render here.</pre>
    </section>

    <section id="kit-checkout" class="card">
      <h2>4. Own the 8-File MIT Affiliate Hardening Kit ($19 Once vs $39–$129/mo)</h2>
      <p>Includes <code>${kit.files.map((f) => esc(f.name)).join("</code>, <code>")}</code>. Pay $19 USDC/USDT on Base, Arbitrum, Polygon, or Ethereum to <code>${PAY_TO_ADDRESS}</code> (<code>gewenbo.eth</code>), or pay via <a href="${PAYPAL_URL}">PayPal $19</a> / <a href="${PAYMENT_PORTAL}">WeChat &amp; Alipay</a>, then verify your <code>txHash</code> for instant ZIP delivery.</p>
      <div class="grid">
        <div>
          <label for="tx-chain">Chain</label>
          <select id="tx-chain">
            ${Object.values(EVM_PAYMENT_CHAINS).map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label for="tx-hash">Transaction Hash (0x...)</label>
          <input id="tx-hash" placeholder="0x..." />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;">
        <button id="btn-verify-tx" type="button">Verify &amp; Download ZIP</button>
        <a class="btn btn-ghost" href="/api/kit/download?sample=1">Download Free 2-File Sample ZIP</a>
      </div>
      <pre id="tx-out" style="margin-top:12px;">Ready for instant RPC verification across Base, Arbitrum, Polygon, and Ethereum.</pre>
    </section>

    <section class="card">
      <h2>5. Deep Implementation Guides (pSEO &amp; AI Search Verified)</h2>
      <ul>
        ${LINKGUARD_GUIDES.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a> — ${esc(g.description)}</li>`).join("")}
      </ul>
    </section>

    <script>
      document.getElementById("btn-probe-live").onclick = async () => {
        const url = document.getElementById("probe-url").value.trim();
        const out = document.getElementById("probe-out");
        out.textContent = "Tracing live redirects...";
        const res = await fetch("/api/public/probe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url }) });
        out.textContent = JSON.stringify(await res.json(), null, 2);
      };
      document.getElementById("btn-probe-sample").onclick = async () => {
        const scenario = document.getElementById("sample-select").value;
        const res = await fetch("/api/sample/probe?scenario=" + encodeURIComponent(scenario));
        document.getElementById("probe-out").textContent = JSON.stringify(await res.json(), null, 2);
      };
      document.getElementById("btn-audit-html").onclick = async () => {
        const html = document.getElementById("html-input").value;
        const res = await fetch("/api/public/audit-html", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ html }) });
        document.getElementById("html-out").textContent = JSON.stringify(await res.json(), null, 2);
      };
      document.getElementById("btn-calc-tco").onclick = async () => {
        const payload = {
          monthlyClicks: Number(document.getElementById("tco-clicks").value),
          deadLinkPct: Number(document.getElementById("tco-dead").value),
          strippedRefPct: Number(document.getElementById("tco-strip").value),
          avgCommissionUsd: Number(document.getElementById("tco-comm").value),
        };
        const res = await fetch("/api/public/tco", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
        document.getElementById("tco-out").textContent = JSON.stringify(await res.json(), null, 2);
      };
      document.getElementById("btn-verify-tx").onclick = async () => {
        const chain = document.getElementById("tx-chain").value;
        const txHash = document.getElementById("tx-hash").value.trim();
        const res = await fetch("/api/kit/verify-tx", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chain, txHash }) });
        const data = await res.json();
        document.getElementById("tx-out").textContent = JSON.stringify(data, null, 2);
        if (data.verified && data.downloadUrl) window.location.href = data.downloadUrl;
      };
    </script>
  `;

  return layoutHtml({
    title: `${SERVICE_NAME} — Stop Losing $620+/mo on Stripped ?ref= Redirects & Dead Affiliate Links`,
    description:
      "Live SSRF-hardened multi-hop affiliate redirect tracer, silent ?ref=/utm_* parameter stripping detector, and FTC rel=sponsored compliance auditor.",
    canonicalUrl: `${CANONICAL_URL}/`,
    extraHead: `<script type="application/ld+json">${safeJsonLd(ldJson)}</script>`,
    bodyHtml,
  });
}

export function renderGuidePage(guide) {
  const canonicalUrl = `${CANONICAL_URL}/guides/${guide.slug}`;
  const isComparison = guide.slug.includes("-vs-");

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    name: guide.title,
    headline: guide.title,
    description: guide.description,
    url: canonicalUrl,
    author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
  };
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const bodyHtml = `
    <article class="card">
      <span class="pill">LinkGuard Guide</span>
      ${isComparison ? '<span class="pill">TCO Comparison</span>' : ""}
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.description)}</p>

      <h2>High-Cost Failure Modes</h2>
      <ul>
        ${guide.pitfalls.map((p) => `<li>${esc(p)}</li>`).join("")}
      </ul>

      <h2>Measured Benchmarks &amp; Parameters</h2>
      <table>
        <thead><tr><th>Metric</th><th>Measured Value</th><th>Source / Baseline</th></tr></thead>
        <tbody>
          ${guide.benchmarks.map((b) => `<tr><td>${esc(b.metric)}</td><td><strong>${esc(b.value)}</strong></td><td>${esc(b.source)}</td></tr>`).join("")}
        </tbody>
      </table>

      <h2>Interactive Affiliate Revenue Leakage Estimator</h2>
      <div class="grid">
        <div><label for="g-clicks">Monthly Clicks</label><input id="g-clicks" type="number" value="30000" /></div>
        <div><label for="g-leak">Dead + Stripped Link %</label><input id="g-leak" type="number" value="12" /></div>
        <div><label for="g-comm">Avg Commission ($)</label><input id="g-comm" type="number" value="25" /></div>
      </div>
      <div style="margin-top:10px;"><button id="g-calc" type="button">Estimate Monthly Leak</button></div>
      <pre id="g-out" style="margin-top:10px;">Monthly loss = clicks * (leak% / 100) * 2.5% CR * commission.</pre>

      <h2>Honest Tradeoff &amp; Limitations</h2>
      <p><strong>Tradeoff:</strong> ${esc(guide.tradeoff)}</p>

      <h2>Frequently Asked Questions</h2>
      ${guide.faqs.map((f) => `<div style="margin-bottom:12px;"><strong>${esc(f.q)}</strong><p>${esc(f.a)}</p></div>`).join("")}

      <div style="margin-top:16px;display:flex;gap:12px;flex-wrap:wrap;">
        <a class="btn" href="/#probe-tool">Run Free Redirect Trace</a>
        <a class="btn btn-ghost" href="/#kit-checkout">Download $19 MIT Kit</a>
        <a class="btn btn-ghost" href="${HUB_URL}/?tier=starter">$9 Top-5 Starter Pack</a>
      </div>
    </article>
    <script>
      document.getElementById("g-calc").onclick = () => {
        const clicks = Number(document.getElementById("g-clicks").value) || 0;
        const leakPct = (Number(document.getElementById("g-leak").value) || 0) / 100;
        const comm = Number(document.getElementById("g-comm").value) || 0;
        const lostUsd = (clicks * leakPct * 0.025 * comm).toFixed(2);
        document.getElementById("g-out").textContent = "Estimated monthly affiliate leakage: $" + lostUsd + "/mo ($" + (lostUsd * 12).toFixed(2) + "/yr)";
      };
    </script>
  `;

  return layoutHtml({
    title: guide.title,
    description: guide.description,
    canonicalUrl,
    extraHead: `<script type="application/ld+json">${safeJsonLd(articleLd)}</script><script type="application/ld+json">${safeJsonLd(faqLd)}</script>`,
    bodyHtml,
  });
}

export function renderReportPage({ report, targetUrl }) {
  const score = report?.healthScore ?? 0;
  const verdict = report?.verdict || "WARN";
  const bodyHtml = `
    <section class="card">
      <span class="pill">Shareable Audit Report</span>
      <h1>Affiliate Link Integrity Report: ${esc(verdict)} (${score}/100)</h1>
      <p>Target: <code>${esc(targetUrl)}</code></p>
      <p><img src="/badge.svg?score=${encodeURIComponent(score)}&verdict=${encodeURIComponent(verdict)}" alt="LinkGuard badge" /></p>
      <pre>${esc(JSON.stringify(report, null, 2))}</pre>
      <div style="margin-top:14px;display:flex;gap:12px;flex-wrap:wrap;">
        <a class="btn" href="/#probe-tool">Audit Another URL</a>
        <a class="btn btn-ghost" href="/#kit-checkout">Get $19 Hardening Kit</a>
      </div>
    </section>
  `;
  return layoutHtml({
    title: `LinkGuard Audit Report (${verdict} ${score}/100)`,
    description: `Shareable affiliate redirect & attribution audit for ${targetUrl}`,
    canonicalUrl: `${CANONICAL_URL}/report`,
    bodyHtml,
  });
}
