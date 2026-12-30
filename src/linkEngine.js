import dns from "node:dns/promises";
import net from "node:net";
import { TRACKED_PARAMS } from "./config.js";

const SHORTENER_HOSTS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "ow.ly",
  "rb.gy",
  "is.gd",
  "cutt.ly",
  "buff.ly",
]);

const AFFILIATE_PARAM_KEYS = new Set(["ref", "aff", "via", "tag", "partner", "subid", "clickid"]);
const UTM_PARAM_KEYS = new Set(["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]);
const CHECKOUT_OR_AFF_HOSTS = [
  "amazon.",
  "amzn.to",
  "gumroad.com",
  "lemonsqueezy.com",
  "stripe.com",
  "paypal.me",
  "paypal.com",
  "partnerstack",
  "impact.com",
  "shareasale.com",
  "cj.com",
];

export const SAMPLE_BROKEN_AFFILIATE_HTML = `<!doctype html>
<html lang="en">
<head><title>Top Dev Tools 2026</title></head>
<body>
  <h1>Best Cloud Hosting Deals</h1>
  <p>Check out our favorite providers below:</p>
  <a href="https://partner.example.com/pricing?ref=indie42&utm_source=blog" target="_blank">Try Partner Cloud</a>
  <a href="https://bit.ly/old-promo-2025">Claim Discount</a>
  <a href="http://insecure.example.org/deal?aff=indie42">Legacy Host</a>
</body>
</html>`;

export const SAMPLE_COMPLIANT_AFFILIATE_HTML = `<!doctype html>
<html lang="en">
<head>
  <title>Top Dev Tools 2026</title>
  <link rel="canonical" href="https://publisher.example.com/best-tools" />
  <meta property="og:image" content="https://publisher.example.com/og.png" />
</head>
<body>
  <p><em>Affiliate disclosure: We may earn a commission when you sign up through links below.</em></p>
  <h1>Best Cloud Hosting Deals</h1>
  <a href="https://partner.example.com/pricing?ref=indie42&utm_source=blog" rel="sponsored nofollow noopener noreferrer" target="_blank">Try Partner Cloud</a>
</body>
</html>`;

export function isPrivateIp(ip) {
  if (!ip || typeof ip !== "string") return true;
  const clean = ip.split("%")[0].trim().toLowerCase();
  if (net.isIPv4(clean)) {
    const parts = clean.split(".").map(Number);
    if (parts[0] === 0 || parts[0] === 10 || parts[0] === 127) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  if (net.isIPv6(clean)) {
    if (clean === "::" || clean === "::1") return true;
    if (clean.startsWith("fc") || clean.startsWith("fd")) return true;
    if (clean.startsWith("fe8") || clean.startsWith("fe9") || clean.startsWith("fea") || clean.startsWith("feb")) return true;
    if (clean.startsWith("::ffff:")) {
      return isPrivateIp(clean.slice(7));
    }
    return false;
  }
  return true;
}

export async function assertSafePublicUrl(rawUrl, dnsLookupFn = dns.lookup) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { ok: false, error: "URL is required." };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: "Invalid URL format." };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "Only http:// and https:// URLs are allowed." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "Embedded credentials in URL are blocked." };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal"
  ) {
    return { ok: false, error: `Blocked local/internal host: ${host}` };
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      return { ok: false, error: `Blocked private IP literal: ${host}` };
    }
    return { ok: true, url: parsed.toString(), parsed };
  }
  try {
    const records = await dnsLookupFn(host, { all: true });
    const list = Array.isArray(records) ? records : [records];
    if (!list.length) {
      return { ok: false, error: `DNS lookup returned no addresses for ${host}` };
    }
    for (const rec of list) {
      if (isPrivateIp(rec?.address)) {
        return { ok: false, error: `Blocked private DNS resolution (${rec.address}) for ${host}` };
      }
    }
  } catch (err) {
    return { ok: false, error: `DNS resolution failed for ${host}: ${err.message}` };
  }
  return { ok: true, url: parsed.toString(), parsed };
}

function extractTrackedParams(urlObj) {
  const found = {};
  for (const k of TRACKED_PARAMS) {
    if (urlObj.searchParams.has(k)) {
      found[k] = urlObj.searchParams.get(k);
    }
  }
  return found;
}

function extractMetaRefresh(html, baseUrl) {
  if (!html || typeof html !== "string") return null;
  const m = html.match(/<meta[^>]+http-equiv=["']?refresh["']?[^>]+content=["'][^"']*url=([^"'\s>]+)/i);
  if (!m) return null;
  try {
    return new URL(m[1], baseUrl).toString();
  } catch {
    return null;
  }
}

function scoreAndVerdict(findings) {
  let penalty = 0;
  for (const f of findings) {
    if (f.severity === "CRITICAL") penalty += 38;
    else if (f.severity === "HIGH") penalty += 22;
    else if (f.severity === "MEDIUM") penalty += 12;
    else penalty += 5;
  }
  const healthScore = Math.max(0, 100 - penalty);
  const hasCritical = findings.some((f) => f.severity === "CRITICAL");
  const hasHigh = findings.some((f) => f.severity === "HIGH");
  const verdict = hasCritical || healthScore < 60 ? "BLOCK" : hasHigh || healthScore < 85 ? "WARN" : "PASS";
  return { healthScore, verdict };
}

export async function probeLiveUrl(rawUrl, opts = {}) {
  const fetchFn = opts.fetchFn || globalThis.fetch;
  const dnsLookupFn = opts.dnsLookupFn || dns.lookup;
  const maxHops = Math.min(10, Math.max(1, Number(opts.maxHops || 8)));
  const timeoutMs = Math.min(12000, Math.max(1000, Number(opts.timeoutMs || 6500)));

  const initialSafe = await assertSafePublicUrl(rawUrl, dnsLookupFn);
  if (!initialSafe.ok) {
    return { ok: false, error: initialSafe.error };
  }

  const startUrlObj = initialSafe.parsed;
  const initialTracked = extractTrackedParams(startUrlObj);
  const hops = [];
  const findings = [];
  const visited = new Set();

  let currentUrl = startUrlObj.toString();
  let finalStatus = 0;
  let finalHtml = "";
  let totalLatencyMs = 0;

  for (let i = 0; i < maxHops; i++) {
    if (visited.has(currentUrl)) {
      findings.push({
        ruleId: "LG-05",
        severity: "CRITICAL",
        title: "Redirect Loop Detected",
        detail: `URL loops back to ${currentUrl}`,
        fix: "Break circular redirect rules on edge/origin.",
      });
      break;
    }
    visited.add(currentUrl);

    const hopSafe = await assertSafePublicUrl(currentUrl, dnsLookupFn);
    if (!hopSafe.ok) {
      findings.push({
        ruleId: "LG-01",
        severity: "CRITICAL",
        title: "Redirect Target Blocked by SSRF Guard",
        detail: hopSafe.error,
        fix: "Remove internal/private redirect targets immediately.",
      });
      break;
    }

    if (hopSafe.parsed.protocol === "http:") {
      findings.push({
        ruleId: "LG-04",
        severity: "HIGH",
        title: "Insecure HTTP Hop Detected",
        detail: `Hop ${i + 1} uses plaintext http:// (${currentUrl}), leaking referrers and params.`,
        fix: "Upgrade affiliate/CTA href directly to https://.",
      });
    }

    if (SHORTENER_HOSTS.has(hopSafe.parsed.hostname.toLowerCase())) {
      findings.push({
        ruleId: "LG-10",
        severity: "MEDIUM",
        title: "Third-Party URL Shortener Dependency",
        detail: `Hop ${i + 1} relies on third-party shortener ${hopSafe.parsed.hostname}, adding latency and cloaking risk.`,
        fix: "Replace with direct merchant link or self-hosted Cloudflare /go/ redirect.",
      });
    }

    const t0 = Date.now();
    let resp;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      resp = await fetchFn(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": "LinkGuard-x402/1.0 (+https://linkguard.psyverse.fun)",
          accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
        },
      });
      clearTimeout(timer);
    } catch (err) {
      const latencyMs = Date.now() - t0;
      totalLatencyMs += latencyMs;
      hops.push({ hop: i + 1, url: currentUrl, status: 0, latencyMs, error: err.message });
      findings.push({
        ruleId: "LG-01",
        severity: "CRITICAL",
        title: "Dead Outbound Link (Network/TLS Failure)",
        detail: `${currentUrl} failed: ${err.message}`,
        fix: "Update or remove dead merchant/checkout URL.",
      });
      break;
    }

    const latencyMs = Date.now() - t0;
    totalLatencyMs += latencyMs;
    finalStatus = resp.status;
    const location = resp.headers?.get?.("location") || "";
    const referrerPolicy = (resp.headers?.get?.("referrer-policy") || "").toLowerCase();

    if (referrerPolicy.includes("no-referrer") && !referrerPolicy.includes("when-downgrade")) {
      findings.push({
        ruleId: "LG-06",
        severity: "MEDIUM",
        title: "Strict no-referrer Policy May Break Merchant Attribution",
        detail: `${currentUrl} sends Referrer-Policy: ${referrerPolicy}`,
        fix: "Use strict-origin-when-cross-origin on affiliate bridge pages.",
      });
    }

    let nextUrl = null;
    if ([301, 302, 303, 307, 308].includes(resp.status) && location) {
      try {
        nextUrl = new URL(location, currentUrl).toString();
      } catch {
        nextUrl = null;
      }
    }

    let bodyText = "";
    if (!nextUrl && resp.status >= 200 && resp.status < 400) {
      const ctype = (resp.headers?.get?.("content-type") || "").toLowerCase();
      if (!ctype || ctype.includes("text/html") || ctype.includes("application/xhtml")) {
        try {
          bodyText = (await resp.text()).slice(0, 131072);
          finalHtml = bodyText;
          const metaTarget = extractMetaRefresh(bodyText, currentUrl);
          if (metaTarget && metaTarget !== currentUrl) {
            nextUrl = metaTarget;
          }
        } catch {
          bodyText = "";
        }
      }
    }

    hops.push({
      hop: i + 1,
      url: currentUrl,
      status: resp.status,
      latencyMs,
      location: nextUrl || undefined,
      trackedParams: extractTrackedParams(hopSafe.parsed),
    });

    if (resp.status >= 400) {
      findings.push({
        ruleId: "LG-01",
        severity: "CRITICAL",
        title: `Dead Outbound Target (HTTP ${resp.status})`,
        detail: `${currentUrl} returned HTTP ${resp.status}, burning 100% of traffic sent to this link.`,
        fix: "Swap URL to active merchant slug or remove broken CTA.",
      });
      break;
    }

    if (!nextUrl) break;
    currentUrl = nextUrl;
  }

  const finalUrlObj = new URL(hops.length ? hops[hops.length - 1].url : startUrlObj.toString());
  const finalTracked = extractTrackedParams(finalUrlObj);

  const strippedAffiliateParams = [];
  const strippedUtmParams = [];
  for (const [k, v] of Object.entries(initialTracked)) {
    if (!(k in finalTracked) || finalTracked[k] !== v) {
      if (AFFILIATE_PARAM_KEYS.has(k)) strippedAffiliateParams.push(k);
      else if (UTM_PARAM_KEYS.has(k)) strippedUtmParams.push(k);
    }
  }

  if (strippedAffiliateParams.length) {
    findings.push({
      ruleId: "LG-02",
      severity: "CRITICAL",
      title: "Silent Affiliate Attribution Parameter Stripped",
      detail: `Parameters [${strippedAffiliateParams.join(", ")}] were present on the start URL but dropped by redirect to ${finalUrlObj.toString()}.`,
      fix: "Configure query-preserving 301 ($request_uri in Nginx or url.searchParams merge in Cloudflare Worker).",
    });
  }
  if (strippedUtmParams.length) {
    findings.push({
      ruleId: "LG-03",
      severity: "HIGH",
      title: "UTM Attribution Parameters Dropped Across Redirect",
      detail: `Parameters [${strippedUtmParams.join(", ")}] disappeared before reaching ${finalUrlObj.toString()}.`,
      fix: "Append incoming query params on edge/server 301 redirects.",
    });
  }
  if (hops.length >= 3) {
    findings.push({
      ruleId: "LG-05",
      severity: "MEDIUM",
      title: `Redirect Chain Too Long (${hops.length} Hops / ${totalLatencyMs}ms)`,
      detail: "Multiple redirect hops degrade mobile conversion and increase timeout drops.",
      fix: "Collapse intermediate redirects into a single direct edge 301.",
    });
  }

  if (finalHtml) {
    if (/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(finalHtml)) {
      findings.push({
        ruleId: "LG-09",
        severity: "LOW",
        title: "Destination Page Marks noindex",
        detail: "Landing page contains <meta name=\"robots\" content=\"noindex\">.",
        fix: "Verify whether noindex is intentional on this money/landing page.",
      });
    }
  }

  // Deduplicate findings by ruleId + detail
  const uniqueFindings = [];
  const seenKey = new Set();
  for (const f of findings) {
    const key = `${f.ruleId}:${f.detail}`;
    if (!seenKey.has(key)) {
      seenKey.add(key);
      uniqueFindings.push(f);
    }
  }

  const { healthScore, verdict } = scoreAndVerdict(uniqueFindings);
  return {
    ok: true,
    startUrl: startUrlObj.toString(),
    finalUrl: finalUrlObj.toString(),
    finalStatus,
    hopCount: hops.length,
    totalLatencyMs,
    initialTrackedParams: initialTracked,
    finalTrackedParams: finalTracked,
    strippedAffiliateParams,
    strippedUtmParams,
    healthScore,
    verdict,
    findingsCount: uniqueFindings.length,
    findings: uniqueFindings,
    hops,
  };
}

function isAffiliateOrMoneyHref(href, pageHost = "") {
  try {
    const u = new URL(href, pageHost ? `https://${pageHost}` : "https://example.com");
    const host = u.hostname.toLowerCase();
    for (const k of AFFILIATE_PARAM_KEYS) {
      if (u.searchParams.has(k)) return true;
    }
    if (SHORTENER_HOSTS.has(host)) return true;
    if (/^\/(go|out|recommends|deal|visit)\//i.test(u.pathname)) return true;
    return CHECKOUT_OR_AFF_HOSTS.some((pat) => host.includes(pat));
  } catch {
    return false;
  }
}

export function auditHtmlLinks({ html = "", pageUrl = "https://example.com/" } = {}) {
  if (!html || typeof html !== "string") {
    return { ok: false, error: "html string is required." };
  }
  const source = html.slice(0, 262144);
  let baseHost = "";
  try {
    baseHost = new URL(pageUrl).hostname.toLowerCase();
  } catch {
    baseHost = "";
  }

  const links = [];
  const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRe.exec(source)) !== null) {
    const attrs = match[1] || "";
    const hrefMatch = attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i);
    if (!hrefMatch) continue;
    const href = hrefMatch[1].trim();
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) {
      continue;
    }
    const relMatch = attrs.match(/\brel\s*=\s*["']([^"']*)["']/i);
    const targetMatch = attrs.match(/\btarget\s*=\s*["']([^"']*)["']/i);
    const relTokens = (relMatch ? relMatch[1] : "").toLowerCase().split(/\s+/).filter(Boolean);
    const isMoneyLink = isAffiliateOrMoneyHref(href, baseHost);
    let isShortener = false;
    let isHttp = false;
    try {
      const u = new URL(href, pageUrl);
      isShortener = SHORTENER_HOSTS.has(u.hostname.toLowerCase());
      isHttp = u.protocol === "http:";
    } catch {
      // ignore relative malformed
    }
    links.push({
      href,
      text: match[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 80),
      rel: relTokens,
      target: targetMatch ? targetMatch[1] : "",
      isAffiliateOrMoney: isMoneyLink,
      isShortener,
      isHttp,
    });
  }

  const findings = [];
  const affiliateLinks = links.filter((l) => l.isAffiliateOrMoney);

  for (const l of affiliateLinks) {
    if (!l.rel.includes("sponsored")) {
      findings.push({
        ruleId: "LG-07",
        severity: "MEDIUM",
        title: "Affiliate/Paid Link Missing rel=\"sponsored\"",
        detail: `${l.href} lacks rel="sponsored" (found rel="${l.rel.join(" ") || "none"}").`,
        fix: 'Add rel="sponsored nofollow noopener noreferrer" to outbound monetization links.',
      });
    }
    if (l.target === "_blank" && !l.rel.includes("noopener")) {
      findings.push({
        ruleId: "LG-07",
        severity: "LOW",
        title: "target=_blank Link Missing rel=\"noopener\"",
        detail: `${l.href} opens a new tab without noopener.`,
        fix: 'Include noopener in rel attribute.',
      });
    }
    if (l.isShortener) {
      findings.push({
        ruleId: "LG-10",
        severity: "MEDIUM",
        title: "Third-Party URL Shortener on Money Link",
        detail: `${l.href} uses an external URL shortener.`,
        fix: "Replace with direct merchant link or self-hosted Cloudflare /go/ route.",
      });
    }
    if (l.isHttp) {
      findings.push({
        ruleId: "LG-04",
        severity: "HIGH",
        title: "Insecure HTTP Outbound Monetization Link",
        detail: `${l.href} uses plaintext http://.`,
        fix: "Switch outbound href to https://.",
      });
    }
  }

  const visibleText = source.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").toLowerCase();
  const hasDisclosure = /(affiliate|commission|sponsored|paid partnership|earn a fee|推广|佣金|赞助)/i.test(visibleText);
  if (affiliateLinks.length > 0 && !hasDisclosure) {
    findings.push({
      ruleId: "LG-08",
      severity: "HIGH",
      title: "Missing Visible FTC / EU Affiliate Disclosure",
      detail: `Page contains ${affiliateLinks.length} affiliate/monetization link(s) with no visible affiliate/commission disclosure.`,
      fix: "Add a clear FTC disclosure above the first affiliate CTA.",
    });
  }

  const hasCanonical = /<link[^>]+rel=["']canonical["']/i.test(source);
  const hasOgImage = /<meta[^>]+property=["']og:image["']/i.test(source);
  if (!hasCanonical || !hasOgImage) {
    findings.push({
      ruleId: "LG-09",
      severity: "LOW",
      title: "Missing Canonical or og:image Link Preview Metadata",
      detail: `canonical=${hasCanonical}, og:image=${hasOgImage}`,
      fix: "Add <link rel=\"canonical\"> and 1200x630 og:image for social/AI preview cards.",
    });
  }

  const { healthScore, verdict } = scoreAndVerdict(findings);
  return {
    ok: true,
    pageUrl,
    totalLinks: links.length,
    affiliateLinksCount: affiliateLinks.length,
    hasFtcDisclosure: hasDisclosure,
    hasCanonical,
    hasOgImage,
    healthScore,
    verdict,
    findingsCount: findings.length,
    findings,
    links: links.slice(0, 30),
  };
}

export function hardenAffiliateSetup({
  targetUrl = "https://merchant.example.com/pricing?ref=partner42",
  slug = "partner",
  disclosureStyle = "ftc-standard",
} = {}) {
  const cleanSlug = String(slug || "partner").replace(/[^a-z0-9-_]/gi, "").toLowerCase() || "partner";
  let parsedTarget;
  try {
    parsedTarget = new URL(targetUrl);
  } catch {
    parsedTarget = new URL("https://merchant.example.com/pricing?ref=partner42");
  }

  const workerJs = `// Cloudflare Worker: Query-preserving /go/${cleanSlug} redirector
const ROUTES = {
  "${cleanSlug}": "${parsedTarget.toString()}",
};

export default {
  async fetch(request) {
    const reqUrl = new URL(request.url);
    const key = reqUrl.pathname.replace(/^\\/go\\//, "").replace(/\\/$/, "");
    const dest = ROUTES[key];
    if (!dest) return new Response("Not Found", { status: 404 });
    const target = new URL(dest);
    for (const [k, v] of reqUrl.searchParams.entries()) {
      if (!target.searchParams.has(k)) target.searchParams.set(k, v);
    }
    return Response.redirect(target.toString(), 302);
  },
};`;

  const nginxConf = `# Nginx: Preserve ?ref= and ?utm_* across HTTP->HTTPS and /go/${cleanSlug} redirects
server {
  listen 80;
  server_name example.com;
  return 301 https://$host$request_uri;
}

location = /go/${cleanSlug} {
  add_header Referrer-Policy "strict-origin-when-cross-origin" always;
  add_header X-Robots-Tag "noindex, nofollow" always;
  return 302 ${parsedTarget.origin}${parsedTarget.pathname}${parsedTarget.search ? parsedTarget.search + "&$args" : "?$args"};
}`;

  const ftcHtmlBlock =
    disclosureStyle === "minimal"
      ? `<p class="ftc-note">Disclosure: Some links below are affiliate links, so we may earn a commission at no cost to you.</p>
<a href="${parsedTarget.toString()}" rel="sponsored nofollow noopener noreferrer" target="_blank">Visit Partner</a>`
      : `<aside class="ftc-disclosure" role="note">
  <strong>Affiliate Disclosure:</strong> We test tools independently. If you buy through links on this page, we may earn a commission at no extra cost to you.
</aside>
<a href="${parsedTarget.toString()}" rel="sponsored nofollow noopener noreferrer" target="_blank">Get Started</a>`;

  const githubActionYaml = `name: linkguard-nightly
on:
  schedule:
    - cron: "0 4 * * *"
  workflow_dispatch:
jobs:
  audit-revenue-links:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: npx -y github:gewenbo01-debug/linkguard-x402 --probe "${parsedTarget.toString()}"`;

  return {
    ok: true,
    slug: cleanSlug,
    targetUrl: parsedTarget.toString(),
    workerJs,
    nginxConf,
    ftcHtmlBlock,
    githubActionYaml,
  };
}

export function calculateLeakageTco({
  monthlyClicks = 25000,
  deadLinkPct = 6,
  strippedRefPct = 8,
  conversionRatePct = 2.5,
  avgCommissionUsd = 28,
  monthlySaasFeeUsd = 99,
} = {}) {
  const clicks = Math.max(0, Number(monthlyClicks) || 0);
  const deadPct = Math.min(100, Math.max(0, Number(deadLinkPct) || 0)) / 100;
  const stripPct = Math.min(100, Math.max(0, Number(strippedRefPct) || 0)) / 100;
  const cr = Math.min(100, Math.max(0, Number(conversionRatePct) || 0)) / 100;
  const aovComm = Math.max(0, Number(avgCommissionUsd) || 0);
  const saasFee = Math.max(0, Number(monthlySaasFeeUsd) || 0);

  const leakRatio = Math.min(1, deadPct + stripPct);
  const lostClicksPerMonth = Math.round(clicks * leakRatio);
  const lostConversionsPerMonth = Number((lostClicksPerMonth * cr).toFixed(2));
  const monthlyRevenueLostUsd = Number((lostConversionsPerMonth * aovComm).toFixed(2));
  const annualRevenueRecoveredUsd = Number((monthlyRevenueLostUsd * 12).toFixed(2));
  const annualSaasSavedUsd = Number((saasFee * 12).toFixed(2));
  const totalYear1ImpactUsd = Number((annualRevenueRecoveredUsd + annualSaasSavedUsd - 19).toFixed(2));

  return {
    ok: true,
    inputs: {
      monthlyClicks: clicks,
      deadLinkPct: Number((deadPct * 100).toFixed(2)),
      strippedRefPct: Number((stripPct * 100).toFixed(2)),
      conversionRatePct: Number((cr * 100).toFixed(2)),
      avgCommissionUsd: aovComm,
      monthlySaasFeeUsd: saasFee,
    },
    lostClicksPerMonth,
    lostConversionsPerMonth,
    monthlyRevenueLostUsd,
    annualRevenueRecoveredUsd,
    annualSaasSavedUsd,
    kitOneTimeUsd: 19,
    totalYear1ImpactUsd,
  };
}

export function getSampleProbe(scenario = "stripped_ref_redirect") {
  if (scenario === "dead_404_affiliate") {
    const htmlAudit = auditHtmlLinks({
      html: SAMPLE_BROKEN_AFFILIATE_HTML,
      pageUrl: "https://publisher.example.com/best-tools",
    });
    return {
      scenario,
      ...htmlAudit,
      note: "Sample HTML audit demonstrating missing rel=sponsored, missing FTC disclosure, bit.ly shortener & http:// downgrade.",
    };
  }
  if (scenario === "clean_affiliate_chain") {
    const htmlAudit = auditHtmlLinks({
      html: SAMPLE_COMPLIANT_AFFILIATE_HTML,
      pageUrl: "https://publisher.example.com/best-tools",
    });
    return {
      scenario,
      ...htmlAudit,
      note: "Calibrated compliant HTML & preserved ?ref= baseline.",
    };
  }
  return {
    scenario: "stripped_ref_redirect",
    ok: true,
    startUrl: "http://partner.example.com/go?ref=indie42&utm_source=hn",
    finalUrl: "https://partner.example.com/pricing",
    finalStatus: 200,
    hopCount: 3,
    totalLatencyMs: 642,
    initialTrackedParams: { ref: "indie42", utm_source: "hn" },
    finalTrackedParams: {},
    strippedAffiliateParams: ["ref"],
    strippedUtmParams: ["utm_source"],
    healthScore: 18,
    verdict: "BLOCK",
    findingsCount: 4,
    findings: [
      {
        ruleId: "LG-04",
        severity: "HIGH",
        title: "Insecure HTTP Hop Detected",
        detail: "Hop 1 uses plaintext http://, risking referrer drop.",
        fix: "Use https:// directly.",
      },
      {
        ruleId: "LG-02",
        severity: "CRITICAL",
        title: "Silent Affiliate Attribution Parameter Stripped",
        detail: "Parameter [ref] was dropped during 301 redirect to /pricing.",
        fix: "Preserve $request_uri or searchParams on redirect.",
      },
      {
        ruleId: "LG-03",
        severity: "HIGH",
        title: "UTM Attribution Parameters Dropped Across Redirect",
        detail: "Parameter [utm_source] disappeared mid-redirect.",
        fix: "Append incoming query params on edge 301.",
      },
      {
        ruleId: "LG-05",
        severity: "MEDIUM",
        title: "Redirect Chain Too Long (3 Hops / 642ms)",
        detail: "Collapse multi-hop redirects into a single hop.",
        fix: "Use direct link or single Cloudflare Worker 302.",
      },
    ],
    hops: [
      { hop: 1, url: "http://partner.example.com/go?ref=indie42&utm_source=hn", status: 301, latencyMs: 185, location: "https://partner.example.com/go?ref=indie42&utm_source=hn" },
      { hop: 2, url: "https://partner.example.com/go?ref=indie42&utm_source=hn", status: 301, latencyMs: 245, location: "https://partner.example.com/pricing" },
      { hop: 3, url: "https://partner.example.com/pricing", status: 200, latencyMs: 212 },
    ],
  };
}

export function generateFixtures() {
  return {
    ok: true,
    version: "1.0.0",
    fixtures: [
      { id: "stripped_ref_redirect", payload: getSampleProbe("stripped_ref_redirect") },
      { id: "dead_404_affiliate", payload: getSampleProbe("dead_404_affiliate") },
      { id: "clean_affiliate_chain", payload: getSampleProbe("clean_affiliate_chain") },
    ],
    hardeningExample: hardenAffiliateSetup({
      targetUrl: "https://sovereign-ai.psyverse.fun/?tier=starter",
      slug: "sovereign-starter",
    }),
  };
}
