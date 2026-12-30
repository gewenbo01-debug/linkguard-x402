#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { handleMcpRequest } from "../src/mcp.js";
import {
  auditHtmlLinks,
  calculateLeakageTco,
  getSampleProbe,
  hardenAffiliateSetup,
  probeLiveUrl,
} from "../src/linkEngine.js";

const args = process.argv.slice(2);

function getArg(flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith("--")) return args[idx + 1];
  return fallback;
}

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const reply = await handleMcpRequest(rpc);
      if (reply !== null) process.stdout.write(`${JSON.stringify(reply)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
} else if (args.includes("--scan-html")) {
  const filePath = path.resolve(getArg("--scan-html", "index.html"));
  const html = fs.readFileSync(filePath, "utf8");
  const res = auditHtmlLinks({ html, pageUrl: getArg("--page-url", "https://example.com/") });
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.verdict === "BLOCK" ? 2 : 0);
} else if (args.includes("--probe")) {
  const url = getArg("--probe", "");
  const res = url ? await probeLiveUrl(url) : getSampleProbe("stripped_ref_redirect");
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.verdict === "BLOCK" ? 2 : 0);
} else if (args.includes("--harden")) {
  const targetUrl = getArg("--harden", "https://sovereign-ai.psyverse.fun/?tier=starter");
  const slug = getArg("--slug", "starter");
  console.log(JSON.stringify(hardenAffiliateSetup({ targetUrl, slug }), null, 2));
} else if (args.includes("--tco")) {
  const monthlyClicks = Number(getArg("--clicks", "25000"));
  console.log(JSON.stringify(calculateLeakageTco({ monthlyClicks }), null, 2));
} else {
  console.log(
    JSON.stringify(
      {
        name: "linkguard-x402",
        usage: [
          "linkguard-x402 --stdio",
          "linkguard-x402 --probe https://example.com/?ref=partner",
          "linkguard-x402 --scan-html ./index.html",
          "linkguard-x402 --harden https://merchant.com/?ref=you --slug deal",
          "linkguard-x402 --tco --clicks 50000",
        ],
      },
      null,
      2
    )
  );
}
