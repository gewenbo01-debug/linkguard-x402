import { CANONICAL_URL, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  auditHtmlLinks,
  calculateLeakageTco,
  getSampleProbe,
  hardenAffiliateSetup,
  probeLiveUrl,
} from "./linkEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "probe_affiliate_redirect",
    description:
      "Trace a live public affiliate or checkout URL across up to 10 HTTP/meta-refresh hops with SSRF protection, detecting 404/5xx dead targets, silent ?ref=/aff=/tag=/utm_* parameter stripping, insecure HTTP hops, and strict Referrer-Policy drops (or pass sample=true).",
    annotations: {
      title: "Live Affiliate Redirect & Param-Strip Probe",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        url: { type: "string", format: "uri", description: "Public http/https URL to trace" },
        sample: { type: "boolean", description: "Return calibrated stripped-ref sample output" },
      },
    },
  },
  {
    name: "audit_affiliate_html",
    description:
      "Audit raw HTML for outbound affiliate/checkout links missing rel='sponsored' or rel='noopener', unmasked URL shorteners (bit.ly/t.co), insecure http:// hrefs, missing FTC disclosures, and missing canonical/og:image tags.",
    annotations: {
      title: "HTML Affiliate & FTC Disclosure Auditor",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        html: { type: "string", maxLength: 262144, description: "HTML document source to audit" },
        pageUrl: { type: "string", format: "uri", description: "Page canonical URL context" },
      },
    },
  },
  {
    name: "generate_affiliate_hardening",
    description:
      "Generate a query-preserving Cloudflare Worker /go/ redirector, Nginx $request_uri snippet, FTC-compliant HTML disclosure + rel='sponsored nofollow noopener', and nightly GitHub Actions CI gate.",
    annotations: {
      title: "Query-Preserving Redirect & FTC Hardening Generator",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        targetUrl: { type: "string", format: "uri", description: "Merchant affiliate URL with ?ref=" },
        slug: { type: "string", description: "Short /go/<slug> route name" },
        disclosureStyle: { type: "string", enum: ["ftc-standard", "minimal"], description: "FTC disclosure variant" },
      },
    },
  },
  {
    name: "calculate_leakage_tco",
    description:
      "Calculate monthly and annual affiliate commission leakage from dead links and stripped ?ref= parameters, plus annual savings vs $39-$129/mo SaaS tools.",
    annotations: {
      title: "Affiliate Revenue Leakage & SaaS TCO Calculator",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        monthlyClicks: { type: "number", minimum: 0 },
        deadLinkPct: { type: "number", minimum: 0, maximum: 100 },
        strippedRefPct: { type: "number", minimum: 0, maximum: 100 },
        conversionRatePct: { type: "number", minimum: 0, maximum: 100 },
        avgCommissionUsd: { type: "number", minimum: 0 },
        monthlySaasFeeUsd: { type: "number", minimum: 0 },
      },
    },
  },
  {
    name: "get_linkguard_health",
    description: "Return LinkGuard x402 service metadata, Base USDC settlement address, and rule coverage.",
    annotations: {
      title: "LinkGuard Service Health",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function jsonRpcError(id, code, message, data = undefined) {
  return { jsonrpc: "2.0", id, error: data ? { code, message, data } : { code, message } };
}

export async function handleMcpRequest(rpc, req = null, opts = {}) {
  const id = rpc?.id ?? null;
  const method = rpc?.method;
  const params = rpc?.params || {};

  if (!rpc || rpc.jsonrpc !== "2.0" || !method) {
    return jsonRpcError(id, -32600, "Invalid JSON-RPC 2.0 request");
  }

  if (method === "initialize") {
    const reqProto = String(params?.protocolVersion || "2025-03-26");
    return jsonRpcResult(id, {
      protocolVersion: reqProto,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      instructions:
        "LinkGuard x402 provides SSRF-safe live redirect tracing, ?ref=/utm_* stripping detection, HTML FTC/rel=sponsored auditing, and query-preserving hardening.",
    });
  }

  if (method === "notifications/initialized") {
    return null;
  }

  if (method === "ping") {
    return jsonRpcResult(id, {});
  }

  if (method === "tools/list") {
    return jsonRpcResult(id, { tools: TOOL_LIST });
  }

  if (method !== "tools/call") {
    return jsonRpcError(id, -32601, `Method not found: ${method}`);
  }

  const name = params?.name;
  const args = params?.arguments || {};

  if (name === "get_linkguard_health") {
    return jsonRpcResult(id, {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            { ok: true, service: SERVICE_NAME, serviceId: SERVICE_ID, version: SERVICE_VERSION, canonicalUrl: CANONICAL_URL },
            null,
            2
          ),
        },
      ],
    });
  }

  if (name === "calculate_leakage_tco") {
    return jsonRpcResult(id, {
      content: [{ type: "text", text: JSON.stringify(calculateLeakageTco(args), null, 2) }],
    });
  }

  if (name === "generate_affiliate_hardening") {
    return jsonRpcResult(id, {
      content: [{ type: "text", text: JSON.stringify(hardenAffiliateSetup(args), null, 2) }],
    });
  }

  if (name === "audit_affiliate_html") {
    const out = args.html ? auditHtmlLinks(args) : getSampleProbe("dead_404_affiliate");
    return jsonRpcResult(id, {
      content: [{ type: "text", text: JSON.stringify(out, null, 2) }],
    });
  }

  if (name === "probe_affiliate_redirect") {
    if (args.sample || !args.url) {
      return jsonRpcResult(id, {
        content: [{ type: "text", text: JSON.stringify(getSampleProbe("stripped_ref_redirect"), null, 2) }],
      });
    }
    const payHeader = extractPaymentHeader(req);
    if (payHeader) {
      const check = await verifyAndSettleX402({
        req,
        amountAtomic: PRICING.probeAtomic,
        resourceUrl: `${CANONICAL_URL}/api/link/probe`,
        description: "Live Multi-Hop Affiliate Redirect & Attribution Probe ($0.01 Base USDC)",
        fetchFn: opts.fetchFn,
      });
      if (!check.paid) {
        const payBody = buildPaymentRequiredBody({
          amountAtomic: PRICING.probeAtomic,
          resourceUrl: `${CANONICAL_URL}/api/link/probe`,
          description: "Live Multi-Hop Affiliate Redirect & Attribution Probe ($0.01 Base USDC)",
        });
        return jsonRpcError(id, -32002, check.reason || "Payment required", payBody);
      }
    }
    const out = await probeLiveUrl(args.url, opts);
    return jsonRpcResult(id, {
      content: [{ type: "text", text: JSON.stringify(out, null, 2) }],
    });
  }

  return jsonRpcError(id, -32602, `Unknown tool: ${name}`);
}
