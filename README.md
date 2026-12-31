# LinkGuard x402 · Live Affiliate Redirect & Attribution Firewall

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-linkguard-x402-c5708c04/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-linkguard-x402-c5708c04)

Live SSRF-hardened multi-hop HTTP redirect tracer, silent `?ref=`/`?utm_*` parameter-stripping detector, HTML `rel="sponsored"` & FTC disclosure auditor, Cloudflare/Nginx query-preserving rule generator, and revenue-leakage TCO calculator.

## Endpoints & Channels

- **Live App**: [https://linkguard.psyverse.fun](https://linkguard.psyverse.fun)
- **Remote MCP**: `https://linkguard.psyverse.fun/mcp` (Streamable HTTP, 5 read-only annotated tools)
- **x402 Base USDC APIs**:
  - `POST /api/link/probe` (`$0.01`) — live multi-hop redirect & attribution parameter trace
  - `POST /api/link/audit-html` (`$0.005`) — outbound affiliate `rel="sponsored"` & FTC disclosure audit
  - `POST /api/link/harden` (`$0.005`) — query-preserving Cloudflare Worker / Nginx & CI gate generator
  - `POST /api/link/tco` (`$0.002`) — monthly affiliate revenue leakage & SaaS TCO calculator
  - `GET /api/link/fixtures` (`$0.002`) — calibrated broken-link & stripped-ref test fixtures
- **CLI / Local stdio MCP**: `npx -y github:gewenbo01-debug/linkguard-x402 --stdio`
- **$19 MIT Kit**: 8-file `linkguard-affiliate-kit-v1.0.zip` via 4-chain USDC/USDT or PayPal.

## Part of Sovereign AI Hub

Bundled in [Sovereign AI Hub](https://sovereign-ai.psyverse.fun) (`120` tools, `All-119-Kit` bundle).
