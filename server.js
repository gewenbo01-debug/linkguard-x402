import http from "node:http";
import { PORT } from "./src/config.js";
import { routeRequest } from "./src/router.js";

const server = http.createServer(routeRequest);
server.listen(PORT, () => {
  console.log(`LinkGuard x402 listening on http://127.0.0.1:${PORT}`);
});
