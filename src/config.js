export const PORT = Number(process.env.PORT || 3000);
export const SERVICE_ID = "io.github.gewenbo01-debug/linkguard-x402";
export const SERVICE_NAME = "LinkGuard x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://linkguard.psyverse.fun";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/linkguard-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/linkguard-x402";
export const GLAMA_BADGE_URL = `${GLAMA_CONNECTOR_URL}/badges/score.svg`;

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const ENS_NAME = "gewenbo.eth";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL =
  process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";

export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LINKGUARD_SIGNING_SECRET =
  process.env.LINKGUARD_SIGNING_SECRET || "linkguard-x402-v1-hmac-signing-key-gewenbo";

export const PRICING = {
  probeUsd: 0.01,
  probeAtomic: "10000", // $0.01 Base USDC
  auditHtmlUsd: 0.005,
  auditHtmlAtomic: "5000", // $0.005 Base USDC
  hardenUsd: 0.005,
  hardenAtomic: "5000", // $0.005 Base USDC
  tcoUsd: 0.002,
  tcoAtomic: "2000", // $0.002 Base USDC
  fixturesUsd: 0.002,
  fixturesAtomic: "2000", // $0.002 Base USDC
  kitUsd: 19,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    id: "base",
    chainId: 8453,
    name: "Base Mainnet",
    rpc: process.env.BASE_RPC_URL || "https://mainnet.base.org",
    tokens: { USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
    decimals: 6,
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    id: "arbitrum",
    chainId: 42161,
    name: "Arbitrum One",
    rpc: process.env.ARBITRUM_RPC_URL || "https://arb1.arbitrum.io/rpc",
    tokens: {
      USDC: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      USDT: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    },
    decimals: 6,
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    id: "polygon",
    chainId: 137,
    name: "Polygon PoS",
    rpc: process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
    decimals: 6,
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    id: "ethereum",
    chainId: 1,
    name: "Ethereum Mainnet",
    rpc: process.env.ETH_RPC_URL || "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
    decimals: 6,
    explorer: "https://etherscan.io/tx/",
  },
};

export const TRACKED_PARAMS = [
  "ref",
  "aff",
  "via",
  "tag",
  "partner",
  "subid",
  "clickid",
  "coupon",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
];

export const SAMPLE_SCENARIOS = [
  { id: "stripped_ref_redirect", label: "301 Redirect Stripped ?ref= & utm_source" },
  { id: "dead_404_affiliate", label: "Dead 404 Merchant + Missing rel=sponsored" },
  { id: "clean_affiliate_chain", label: "Clean 1-Hop Preserved ?ref= & FTC Compliant" },
];

export const LINKGUARD_GUIDES = [
  {
    slug: "affiliate-redirect-ref-parameter-stripping",
    title: "How 301 Redirects Silently Strip ?ref= & ?utm_source= Affiliate Commissions",
    description:
      "Measure silent affiliate commission loss when HTTP-to-HTTPS or trailing-slash 301 redirects drop query strings, and enforce query-preserving Cloudflare and Nginx rules.",
    keywords: [
      "301 redirect drops query string",
      "affiliate ref parameter stripped",
      "utm tracking lost on redirect",
      "preserve query string nginx cloudflare",
    ],
    pitfalls: [
      "HTTP-to-HTTPS or www-to-apex 301 rules configured without $request_uri strip ?ref=, ?tag=, and ?utm_source= before the merchant ever sees them.",
      "Meta-refresh bridge pages and URL shorteners drop Referer headers, which causes cookie-based affiliate programs to attribute conversions to direct traffic.",
      "Trailing-slash normalization (/go/tool -> /go/tool/) in static hosts frequently drops query parameters unless preserveQueryString is explicitly enabled.",
    ],
    benchmarks: [
      { metric: "Silent ?ref= drop rate on misconfigured 301s", value: "100% lost attribution", source: "HTTP redirect trace" },
      { metric: "Multi-hop redirect latency tax (3+ hops)", value: "420–950 ms extra TTFB", source: "Mobile checkout benchmark" },
      { metric: "Typical monthly revenue leak at 50k clicks", value: "$620–$2,400 / mo", source: "Affiliate leakage model" },
    ],
    tradeoff:
      "Redirect tracing verifies query preservation along HTTP hops and meta-refresh bridges, but client-side React/Next.js router.replace() calls that strip query strings after hydration require headless browser replay.",
    faqs: [
      {
        q: "Why does an HTTP 301 redirect strip my affiliate ?ref= parameter?",
        a: "Many CDN bulk redirects and Nginx rewrite rules target a static destination URL without appending $request_uri or $args, discarding every query parameter on the first hop.",
      },
      {
        q: "How does LinkGuard x402 detect stripped affiliate parameters automatically?",
        a: "LinkGuard traces up to 10 HTTP and meta-refresh hops with SSRF protection, compares query keys present on the entry URL against the final landing URL, and flags missing ref, aff, tag, via, or utm_* parameters.",
      },
      {
        q: "Does LinkGuard check Referrer-Policy headers on affiliate bridge pages?",
        a: "Yes. If a bridge page returns Referrer-Policy: no-referrer, merchants relying on HTTP Referer attribution cannot credit your site even when the link loads 200 OK.",
      },
      {
        q: "How can I fix query stripping in Cloudflare Workers or Nginx?",
        a: "In Nginx use return 301 https://$host$request_uri; and in Cloudflare Workers merge incoming url.searchParams onto the target URL before returning Response.redirect().",
      },
      {
        q: "Can AI content agents call LinkGuard before publishing pSEO pages?",
        a: "Yes. Agents can call POST /api/link/probe ($0.01 Base USDC via x402) or connect via Streamable HTTP MCP at /mcp with zero API keys.",
      },
    ],
  },
  {
    slug: "ftc-affiliate-disclosure-rel-sponsored-audit",
    title: "Google rel=sponsored & FTC Affiliate Disclosure Compliance Checklist (2026)",
    description:
      "Avoid Google manual spam actions and FTC enforcement by validating rel=sponsored noopener noreferrer and visible affiliate disclosures across every outbound revenue link.",
    keywords: [
      "rel sponsored affiliate links",
      "ftc affiliate disclosure audit",
      "google spam policy affiliate links",
      "rel noopener noreferrer affiliate",
    ],
    pitfalls: [
      "Outbound links with ?ref=, ?tag=, or /go/ cloaked paths left without rel=\"sponsored\" violate Google Search Spam Policies for paid endorsements.",
      "Placing affiliate disclosure text only in a buried sitewide /terms page rather than near outbound links fails FTC clear-and-conspicuous guidance.",
      "Links using target=\"_blank\" without rel=\"noopener\" expose window.opener on older browsers and fail automated security hygiene audits.",
    ],
    benchmarks: [
      { metric: "Google manual action risk with missing rel=sponsored", value: "High on review/pSEO sites", source: "Google Search Spam Policy" },
      { metric: "Target outbound link attribute string", value: "rel=\"sponsored nofollow noopener\"", source: "SEO + Security baseline" },
      { metric: "Audit speed per 250-KB HTML page", value: "< 8 ms deterministic", source: "LinkGuard HTML Engine" },
    ],
    tradeoff:
      "Deterministic HTML auditing catches missing rel attributes and missing disclosure phrases instantly without LLM cost, though nuanced editorial endorsement tone remains a human editorial judgment.",
    faqs: [
      {
        q: "Should affiliate links use rel=\"sponsored\" or rel=\"nofollow\"?",
        a: "Google explicitly recommends rel=\"sponsored\" for affiliate links, and pairing rel=\"sponsored nofollow noopener\" satisfies both modern search crawlers and legacy nofollow parsers.",
      },
      {
        q: "Where must an FTC affiliate disclosure appear on a landing page?",
        a: "It should appear clearly and conspicuously near the top of the page or immediately before the first affiliate link, not hidden in a footer or separate legal page.",
      },
      {
        q: "What outbound URL patterns does LinkGuard treat as affiliate or monetization links?",
        a: "LinkGuard inspects parameters like ref, aff, via, tag, partner, subid, clickid, plus known cloaked paths (/go/, /out/, /recommends/) and merchant/checkout hosts (Amazon, Gumroad, LemonSqueezy, Stripe, PayPal).",
      },
      {
        q: "Can LinkGuard audit static HTML before I deploy to Vercel or Cloudflare?",
        a: "Yes. Run npx linkguard-x402 --scan-html ./dist/index.html offline in CI with zero network calls or API keys.",
      },
      {
        q: "How much does automated HTML compliance auditing cost via x402?",
        a: "POST /api/link/audit-html costs $0.005 USDC on Base per page, or you can self-host the $19 MIT Affiliate Kit forever.",
      },
    ],
  },
  {
    slug: "dead-affiliate-link-checker-ci-gate",
    title: "Dead Affiliate Link Checker & Nightly GitHub Actions Gate for pSEO Sites",
    description:
      "Stop sending paid search and organic pSEO traffic to 404 merchant pages, expired checkout links, and shut-down affiliate programs with an automated CI gate.",
    keywords: [
      "dead affiliate link checker",
      "broken link github action",
      "pseo outbound link monitor",
      "404 checkout link detector",
    ],
    pitfalls: [
      "Merchant affiliate programs shut down or rotate landing slugs without notice, turning high-ranking review CTAs into 404 pages.",
      "Standard link checkers mark 302 redirects to a generic homepage as '200 OK' even though the product deep-link and ?ref= commission were destroyed.",
      "Enterprise SEO crawlers charge $99–$129/mo and still miss query-string stripping on affiliate hops.",
    ],
    benchmarks: [
      { metric: "Typical annual affiliate link rot on SaaS review sites", value: "8%–18% per year", source: "pSEO portfolio audit" },
      { metric: "SSRF-safe hop tracer timeout & cap", value: "10 hops / 8s timeout", source: "LinkGuard Probe" },
      { metric: "Self-hosted CI gate monthly fee", value: "$0 / mo (MIT kit)", source: "LinkGuard vs $129/mo SaaS" },
    ],
    tradeoff:
      "Automated HTTP probes detect 404/410/5xx failures and redirect query drops immediately, but merchants behind aggressive WAF bot challenges (403/503) may require allowlisting or User-Agent tuning.",
    faqs: [
      {
        q: "Why do normal broken-link checkers miss broken affiliate links?",
        a: "Most link checkers only check whether the final HTTP status is 200. When a merchant redirects /deal?ref=you to / (200 OK), the status looks green while your commission tracking is gone.",
      },
      {
        q: "How does LinkGuard prevent SSRF when probing arbitrary URLs?",
        a: "LinkGuard validates URL schemes, blocks localhost/metadata hostnames, resolves DNS before connecting, and rejects RFC1918, loopback, link-local, and IPv6 ULA addresses on every redirect hop.",
      },
      {
        q: "Can I run LinkGuard on a nightly GitHub Actions schedule?",
        a: "Yes. The hardening generator outputs a ready-to-paste .github/workflows/linkguard.yml cron job that fails the build if any revenue link returns 4xx/5xx or strips ?ref=.",
      },
      {
        q: "Does LinkGuard also verify Stripe, Gumroad, LemonSqueezy, and PayPal checkout links?",
        a: "Yes. Checkout links are traced through all hops and verified for HTTP 200 availability and HTTPS enforcement.",
      },
      {
        q: "What is included in the $19 MIT Affiliate Kit?",
        a: "Eight standalone MIT files: live redirect probe, ref-strip detector, Cloudflare Worker query-preserving redirector, Nginx config, FTC HTML blocks, GitHub Action YAML, and self-tests.",
      },
    ],
  },
  {
    slug: "url-shortener-cloaking-latency-vs-clean-go-links",
    title: "URL Shorteners vs Self-Hosted /go/ Links: Latency, Cloaking & Attribution",
    description:
      "Compare bit.ly and third-party shorteners against self-hosted Cloudflare Worker /go/ links that preserve ?ref= and ?utm_* parameters without third-party outages.",
    keywords: [
      "affiliate link cloaking",
      "cloudflare worker go links",
      "url shortener latency conversion",
      "preserve utm go redirect",
    ],
    pitfalls: [
      "Third-party shorteners add 1–3 extra TLS handshakes (250–600 ms) on mobile networks before the merchant page even begins loading.",
      "Public shortener domains are frequently blocked by corporate firewalls, Slack link unfurlers, and ad platforms.",
      "Amazon Associates and several fintech affiliate programs forbid cloaking their links behind opaque shorteners.",
    ],
    benchmarks: [
      { metric: "Cloudflare edge /go/ redirect latency", value: "12–35 ms", source: "Edge Worker benchmark" },
      { metric: "Multi-hop shortener + tracker latency", value: "380–900 ms", source: "Mobile 4G trace" },
      { metric: "Conversion drop per extra 1s mobile delay", value: "7%–20% drop", source: "Checkout funnel telemetry" },
    ],
    tradeoff:
      "Choose Bitly Enterprise if your enterprise marketing team needs SSO, physical QR print campaign analytics, and branded SMS short links; choose self-hosted /go/ redirects when you need zero third-party hop latency and strict ?ref= preservation (while avoiding cloaking Amazon Associates URLs where program rules require clear destination visibility).",
    faqs: [
      {
        q: "Do third-party URL shorteners hurt affiliate conversion rates?",
        a: "Yes. Extra DNS lookups, TLS handshakes, and intermediary hops add hundreds of milliseconds on mobile connections and sometimes strip referrer headers.",
      },
      {
        q: "How does a self-hosted Cloudflare Worker /go/ router preserve parameters?",
        a: "It copies dynamic query parameters from the incoming request (like subid or utm_campaign) onto the base merchant URL while keeping your affiliate ?ref= intact.",
      },
      {
        q: "Can LinkGuard flag third-party shorteners in existing HTML?",
        a: "Yes. Rule LG-10 flags bit.ly, tinyurl.com, t.co, ow.ly, and rb.gy links so you can replace them with direct or first-party edge links.",
      },
      {
        q: "Should Amazon amzn.to links be wrapped in /go/ redirects?",
        a: "No. Amazon Associates Operating Agreement generally prohibits cloaking or obscuring that a link leads to Amazon; link directly with rel=\"sponsored\" and your ?tag=.",
      },
      {
        q: "Can I verify existing /go/ links in bulk via CLI?",
        a: "Yes. Pass any HTML file or URL list to npx linkguard-x402 --scan-html or POST /api/link/probe.",
      },
    ],
  },
  {
    slug: "linkguard-vs-lasso-ahrefs-affilimate-tco",
    title: "LinkGuard x402 vs Lasso Pro ($39/mo) vs Ahrefs ($129/mo) vs Affilimate ($99/mo)",
    description:
      "Compare recurring affiliate SaaS subscriptions against LinkGuard x402 pay-per-call USDC probes ($0.01/call) and the $19 one-time MIT self-hosted Affiliate Kit.",
    keywords: [
      "lasso alternative affiliate",
      "affilimate alternative",
      "ahrefs broken link alternative",
      "affiliate monitoring tco",
    ],
    pitfalls: [
      "WordPress-only plugins like Lasso ($39–$299/mo) cannot run in Next.js, Astro, static HTML, or AI-agent pSEO pipelines.",
      "General SEO suites ($99–$129/mo) focus on backlink metrics and miss silent ?ref= stripping on multi-hop 301s.",
      "Recurring monthly seats compound to $468–$1,548/year even for lean indie publishers running 1–5 niche sites.",
    ],
    benchmarks: [
      { metric: "Lasso Pro / Growth subscription", value: "$39–$119 / mo ($468–$1,428/yr)", source: "Public SaaS pricing" },
      { metric: "Affilimate / Ahrefs Lite", value: "$99–$129 / mo ($1,188–$1,548/yr)", source: "Public SaaS pricing" },
      { metric: "LinkGuard MIT Kit (one-time)", value: "$19 once ($0/mo forever)", source: "LinkGuard x402" },
    ],
    tradeoff:
      "Choose Lasso Pro or Affilimate if you run an enterprise WordPress editorial network that requires visual comparison tables and automated merchant CSV revenue aggregation; choose LinkGuard when you ship Next.js, Astro, static pSEO, CI/CD, or AI agent pipelines.",
    faqs: [
      {
        q: "When is LinkGuard better than Lasso Pro or Affilimate?",
        a: "When you deploy Next.js, Astro, Hugo, or static pSEO sites on Vercel/Cloudflare, or run AI agents that need programmatic HTTP 402 / MCP link audits instead of a WordPress plugin.",
      },
      {
        q: "When should I still pay for Affilimate or Lasso?",
        a: "If you run a WordPress blog and want visual product comparison cards plus automated merchant network revenue aggregation inside WP Admin.",
      },
      {
        q: "How does LinkGuard calculate monthly affiliate revenue leakage?",
        a: "It multiplies monthly outbound clicks by dead-link rate plus stripped-ref rate, conversion rate, and average commission per conversion to show exact recoverable dollars.",
      },
      {
        q: "How can I pay for the $19 MIT Affiliate Kit?",
        a: "Pay $19 USDC/USDT on Base, Arbitrum, Polygon, or Ethereum and verify your txHash on /#kit-checkout for instant ZIP download, or pay via PayPal / WeChat / Alipay.",
      },
      {
        q: "Are all LinkGuard MCP tools read-only and safe for autonomous agents?",
        a: "Yes. Every tool in /mcp carries readOnlyHint: true and destructiveHint: false.",
      },
    ],
  },
];
