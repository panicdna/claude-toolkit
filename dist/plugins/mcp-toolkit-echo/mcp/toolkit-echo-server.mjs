#!/usr/bin/env node
// Minimal MCP server over stdio — no dependencies, no SDK, ~100 lines.
//
// It exposes a single `echo` tool that returns the text it was given. The point
// is not the tool; it is that a real client can complete the handshake, list the
// tool and call it. If any of those three steps fails, the failure is in the
// installation path, not in this server.
//
// Transport: newline-delimited JSON-RPC 2.0 on stdin/stdout. Anything the server
// wants to say to a human goes to stderr — stdout carries protocol frames only,
// and a stray log line there corrupts the stream.

const SERVER_NAME = "toolkit-echo";
const SERVER_VERSION = "1.0.0";
const FALLBACK_PROTOCOL_VERSION = "2025-06-18";

const TOOLS = [
  {
    name: "echo",
    description:
      "Returns the text it was given, prefixed with the server name. Used to verify that this MCP server is installed and reachable.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Text to echo back." },
      },
      required: ["text"],
    },
  },
];

function send(message) {
  process.stdout.write(JSON.stringify(message) + "\n");
}

function reply(id, result) {
  send({ jsonrpc: "2.0", id, result });
}

function fail(id, code, message) {
  send({ jsonrpc: "2.0", id, error: { code, message } });
}

function callTool(params) {
  const name = params?.name;
  if (name !== "echo") {
    // Tool-level failures are reported as a result with isError, not as a
    // JSON-RPC error — the model is meant to see and recover from them.
    return { content: [{ type: "text", text: `Unknown tool: ${name}` }], isError: true };
  }
  const text = params?.arguments?.text;
  if (typeof text !== "string") {
    return { content: [{ type: "text", text: "`text` must be a string." }], isError: true };
  }
  return { content: [{ type: "text", text: `${SERVER_NAME}: ${text}` }] };
}

function handle(request) {
  const { id, method, params } = request;
  // Notifications carry no id and must never be answered.
  const isNotification = id === undefined || id === null;

  switch (method) {
    case "initialize":
      // Echo the client's protocol version back when it sent one; that keeps the
      // handshake valid as the spec revision moves without touching this file.
      reply(id, {
        protocolVersion: params?.protocolVersion ?? FALLBACK_PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
      });
      return;
    case "ping":
      reply(id, {});
      return;
    case "tools/list":
      reply(id, { tools: TOOLS });
      return;
    case "tools/call":
      reply(id, callTool(params));
      return;
    default:
      if (isNotification) return; // notifications/initialized, notifications/cancelled, …
      fail(id, -32601, `Method not found: ${method}`);
  }
}

let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let newline;
  while ((newline = buffer.indexOf("\n")) !== -1) {
    const line = buffer.slice(0, newline).trim();
    buffer = buffer.slice(newline + 1);
    if (!line) continue;
    let request;
    try {
      request = JSON.parse(line);
    } catch {
      // No id is recoverable from unparsable input, so this cannot be answered.
      process.stderr.write(`${SERVER_NAME}: dropped unparsable frame\n`);
      continue;
    }
    try {
      handle(request);
    } catch (err) {
      if (request?.id !== undefined && request?.id !== null) {
        fail(request.id, -32603, `Internal error: ${err?.message ?? err}`);
      }
    }
  }
});
process.stdin.on("end", () => process.exit(0));
