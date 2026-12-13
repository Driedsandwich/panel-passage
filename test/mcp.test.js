import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { samplePage } from "../core/sample-page.js";

const server = fileURLToPath(new URL("../mcp/server.js", import.meta.url));
const schema = JSON.parse(readFileSync(new URL("../api/panel_passage.json", import.meta.url), "utf8"));

function session(version, ...messages) {
  const frames = [
    {
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: version,
        capabilities: {},
        clientInfo: { name: "stdio-test", version: "1.0.0" },
      },
    },
    { method: "notifications/initialized" },
    ...messages,
  ];
  const input = frames.map((frame) => typeof frame === "string"
    ? frame : JSON.stringify({ jsonrpc: "2.0", ...frame })).join("\n") + "\n";
  // File-backed stdio also works in sandboxes that block Node's child-process sockets.
  const directory = mkdtempSync(join(tmpdir(), "panel-passage-test-"));
  const inputFile = join(directory, "input");
  const outputFile = join(directory, "output");
  const errorFile = join(directory, "error");
  const stdio = [];
  try {
    writeFileSync(inputFile, input);
    stdio.push(openSync(inputFile, "r"));
    stdio.push(openSync(outputFile, "w"));
    stdio.push(openSync(errorFile, "w"));
    const result = spawnSync(process.execPath, [server], { stdio, timeout: 5000 });
    const stderr = readFileSync(errorFile, "utf8");
    assert.ifError(result.error);
    assert.equal(result.status, 0, stderr);
    assert.equal(stderr, "");
    return readFileSync(outputFile, "utf8").trimEnd().split("\n").map(JSON.parse);
  } finally {
    stdio.forEach((descriptor) => closeSync(descriptor));
    rmSync(directory, { recursive: true });
  }
}

test("MCP initializes, lists the tool with both schemas and calls the shared core", () => {
  const [hello, tools, answer, ...extra] = session("2025-11-25",
    { id: 2, method: "tools/list" },
    { id: "call", method: "tools/call", params: { name: schema.name, arguments: { page: samplePage } } }
  );
  assert.equal(hello.result.protocolVersion, "2025-11-25");
  assert.deepEqual(hello.result.capabilities, { tools: {} });
  assert.deepEqual(tools.result.tools, [schema]);
  assert.equal(answer.id, "call");
  const output = answer.result.structuredContent;
  assert.deepEqual(JSON.parse(answer.result.content[0].text), output);
  assert.equal(output.inversions.length, 1);
  assert.equal(output.inversions[0].expectedFirst, "thanks");
  assert.equal(output.inversions[0].expectedSecond, "reply");
  assert.deepEqual(output.visualOrder, output.order);
  assert.deepEqual(output.onePanelSequence, output.order);
  assert.deepEqual(output.domOrder, ["ask", "offer", "thanks", "reply"]);
  assert.deepEqual(output.focusOrder, output.domOrder);
  assert.deepEqual(extra, []);
});

test("MCP accepts a supplied order and reports domain errors as tool errors", () => {
  const call = (id, order) => ({
    id, method: "tools/call", params: { name: schema.name, arguments: { page: samplePage, order } },
  });
  const [hello, supplied, invalid] = session("2025-06-18",
    call(2, samplePage.authoredOrder),
    call(3, [])
  );
  assert.equal(hello.result.protocolVersion, "2025-06-18");
  const output = supplied.result.structuredContent;
  assert.deepEqual(output.order, samplePage.authoredOrder);
  assert.deepEqual(output.focusOrder, ["ask", "offer", "reply", "thanks"]);
  assert.equal(output.inversions.length, 1);
  assert.equal(invalid.result.isError, true);
  assert.match(invalid.result.content[0].text, /each expected id/);
});

test("MCP negotiates a version and continues after malformed or unknown requests", () => {
  const [hello, malformed, unknown, ping] = session("unsupported",
    "{bad json",
    { id: 2, method: "tools/call", params: { name: "other" } },
    { id: 3, method: "ping" }
  );
  assert.equal(hello.result.protocolVersion, "2025-11-25");
  assert.equal(malformed.error.code, -32700);
  assert.equal(unknown.error.code, -32602);
  assert.deepEqual(ping.result, {});
});
