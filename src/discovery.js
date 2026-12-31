import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  GITHUB_REPO_URL,
  HUB_URL,
  LINKGUARD_GUIDES,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { calculateLeakageTco, getSampleProbe, hardenAffiliateSetup } from "./linkEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      maxAmountRequired: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      resource: resourceUrl,
      description,
      mimeType: "application/json",
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "POST",
      url: `${baseUrl}/api/link/probe`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Live SSRF-hardened multi-hop redirect tracer & silent ?ref=/utm_* parameter-stripping auditor ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.probeAtomic,
        "Live Multi-Hop Affiliate Redirect & Attribution Probe ($0.01 Base USDC)",
        `${baseUrl}/api/link/probe`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/link/audit-html`,
      pricing: "$0.005 USDC (Base)",
      description:
        "Outbound affiliate link rel=sponsored, URL shortener & FTC disclosure compliance auditor ($0.005 Base USDC)",
      accepts: buildAccept(
        PRICING.auditHtmlAtomic,
        "HTML Outbound Affiliate & FTC Compliance Audit ($0.005 Base USDC)",
        `${baseUrl}/api/link/audit-html`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/link/harden`,
      pricing: "$0.005 USDC (Base)",
      description:
        "Generate query-preserving Cloudflare Worker, Nginx $request_uri, FTC HTML & CI gate ($0.005 Base USDC)",
      accepts: buildAccept(
        PRICING.hardenAtomic,
        "Query-Preserving Redirect & FTC Hardening Generator ($0.005 Base USDC)",
        `${baseUrl}/api/link/harden`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/link/tco`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Calculate monthly affiliate revenue leakage & SaaS savings vs Lasso/Ahrefs/Affilimate ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.tcoAtomic,
        "Affiliate Revenue Leakage & SaaS TCO Calculator ($0.002 Base USDC)",
        `${baseUrl}/api/link/tco`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/link/fixtures`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Calibrated stripped-ref redirect & broken affiliate HTML test fixtures ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.fixturesAtomic,
        "Calibrated Affiliate Link & Redirect Test Fixtures ($0.002 Base USDC)",
        `${baseUrl}/api/link/fixtures`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Live Affiliate Redirect Tracer & Attribution Firewall`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/probe`,
    resources: endpoints.map((e) => e.url),
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Live SSRF-hardened affiliate redirect tracer, silent ?ref=/utm_* stripping detector & FTC rel=sponsored auditor via x402 ($0.01), MCP & CLI.",
    url: baseUrl,
    mcpEndpoint: `${baseUrl}/mcp`,
    transport: "streamable-http",
    repository: GITHUB_REPO_URL,
    paymentPortal: PAYMENT_PORTAL,
    payTo: PAY_TO_ADDRESS,
    hub: HUB_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sample = getSampleProbe("stripped_ref_redirect");
  const hardenSample = hardenAffiliateSetup({ slug: "partner" });
  const tcoSample = calculateLeakageTco({});

  return {
    openapi: "3.1.0",
    info: {
      title: `${SERVICE_NAME} API`,
      version: SERVICE_VERSION,
      description:
        "Live SSRF-hardened affiliate redirect tracer, silent ?ref=/utm_* parameter stripping detector & FTC rel=sponsored compliance auditor.",
      "x-guidance":
        "Use free GET /api/sample/probe for demos. Call POST /api/link/probe ($0.01 Base USDC) to trace live redirect chains, POST /api/link/audit-html ($0.005) to check HTML rel=sponsored + FTC disclosure, or connect Streamable HTTP MCP at /mcp.",
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          summary: "Service health & pricing metadata",
          responses: { 200: { description: "Healthy JSON payload" } },
        },
      },
      "/api/sample/probe": {
        get: {
          summary: "Free calibrated affiliate redirect & HTML compliance samples",
          parameters: [{ name: "scenario", in: "query", schema: { type: "string" } }],
          responses: { 200: { description: "Sample probe output" } },
        },
      },
      "/api/link/probe": {
        post: {
          summary: "Live SSRF-hardened multi-hop redirect & ?ref=/utm_* stripping audit",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.probeUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    url: { type: "string", format: "uri" },
                    sample: { type: "boolean" },
                  },
                },
                example: { url: "https://example.com/?ref=indie42&utm_source=hn" },
              },
            },
          },
          responses: {
            200: {
              description: "Redirect hop trace & stripped parameter findings",
              content: { "application/json": { example: sample } },
            },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/link/audit-html": {
        post: {
          summary: "Audit HTML page outbound affiliate rel=sponsored & FTC disclosures",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.auditHtmlUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          responses: {
            200: { description: "HTML affiliate & FTC compliance report" },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/link/harden": {
        post: {
          summary: "Generate query-preserving Cloudflare Worker, Nginx & FTC blocks",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.hardenUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          responses: {
            200: { description: "Hardening artifacts", content: { "application/json": { example: hardenSample } } },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/link/tco": {
        post: {
          summary: "Calculate monthly affiliate revenue leakage & SaaS TCO",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.tcoUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          responses: {
            200: { description: "TCO breakdown", content: { "application/json": { example: tcoSample } } },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/link/fixtures": {
        get: {
          summary: "Fetch calibrated affiliate redirect & HTML test fixtures",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.fixturesUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          responses: {
            200: { description: "Calibrated fixture pack" },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Live SSRF-hardened affiliate redirect tracer, silent ?ref=/utm_* parameter stripping detector, and FTC rel=sponsored compliance firewall.

- Home & Free Simulator: ${baseUrl}/
- Remote MCP (Streamable HTTP): ${baseUrl}/mcp
- x402 Catalog: ${baseUrl}/.well-known/x402.json
- OpenAPI 3.1: ${baseUrl}/openapi.json
- Shareable Report: ${baseUrl}/report?url=https://sovereign-ai.psyverse.fun/?tier=starter
- Paid x402 Endpoints (Base USDC -> ${PAY_TO_ADDRESS}):
  - POST ${baseUrl}/api/link/probe ($0.01)
  - POST ${baseUrl}/api/link/audit-html ($0.005)
  - POST ${baseUrl}/api/link/harden ($0.005)
  - POST ${baseUrl}/api/link/tco ($0.002)
  - GET ${baseUrl}/api/link/fixtures ($0.002)
- $19 MIT Affiliate Hardening Kit: ${baseUrl}/#kit-checkout
- Sovereign AI All-125-Kit Bundle ($59): ${HUB_URL}/
- Guides:
${LINKGUARD_GUIDES.map((g) => `  - ${baseUrl}/guides/${g.slug} — ${g.title}`).join("\n")}
`;
}
