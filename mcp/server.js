import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { applyOrder, compare, viewsFromOrder, visualOrder } from "../core/panel-passage.js";

const tool = JSON.parse(readFileSync(new URL("../api/panel_passage.json", import.meta.url), "utf8"));
const versions = ["2025-11-25", "2025-06-18"];
const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
let initialized = false;

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function send(message) {
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n");
}

function error(id, code, message) {
  send({ id, error: { code, message } });
}

function callTool(args = {}) {
  try {
    const { page, order: requestedOrder } = args;
    const inversions = compare(page);
    const visual = visualOrder(page);
    const order = applyOrder(page, requestedOrder === undefined ? visual : requestedOrder);
    const structuredContent = { visualOrder: visual, inversions, order, ...viewsFromOrder(order) };
    return {
      structuredContent,
      content: [{ type: "text", text: JSON.stringify(structuredContent) }],
    };
  } catch (failure) {
    if (!(failure instanceof TypeError)) throw failure;
    return { isError: true, content: [{ type: "text", text: failure.message }] };
  }
}

function handle(message) {
  const validId = Number.isInteger(message?.id) || typeof message?.id === "string";
  const id = validId ? message.id : undefined;
  if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string"
    || (Object.hasOwn(message, "id") && !validId)) {
    error(id, -32600, "Invalid request");
    return;
  }
  if (!validId) return; // Notifications have no reply.

  const { method, params } = message;
  if (params !== undefined && !isObject(params)) {
    error(id, -32602, "Request params must be an object.");
    return;
  }
  if (method === "initialize") {
    if (initialized || typeof params?.protocolVersion !== "string") {
      error(id, -32602, "Initialize once with a protocolVersion string.");
      return;
    }
    const requested = params.protocolVersion;
    const protocolVersion = versions.includes(requested) ? requested : versions[0];
    initialized = true;
    send({
      id,
      result: {
        protocolVersion,
        capabilities: { tools: {} },
        serverInfo: { name: "panel-passage", version: "0.1.0" },
      },
    });
  } else if (method === "ping") {
    send({ id, result: {} });
  } else if (!initialized) {
    error(id, -32002, "Initialize the session first.");
  } else if (method === "tools/list") {
    send({ id, result: { tools: [tool] } });
  } else if (method === "tools/call") {
    if (params?.name !== tool.name) {
      error(id, -32602, `Unknown tool. Use ${tool.name}.`);
    } else if (params.arguments !== undefined && !isObject(params.arguments)) {
      error(id, -32602, "Tool arguments must be an object.");
    } else {
      send({ id, result: callTool(params.arguments) });
    }
  } else {
    error(id, -32601, "Method not found");
  }
}

for await (const line of input) {
  if (!line.trim()) continue;
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    error(undefined, -32700, "Parse error");
    continue;
  }
  try {
    handle(message);
  } catch {
    const id = Number.isInteger(message?.id) || typeof message?.id === "string" ? message.id : undefined;
    error(id, -32603, "Internal error");
  }
}
