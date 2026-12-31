import test from "node:test";
import assert from "node:assert/strict";

import { apply, __internal } from "../index.js";

const SAMPLE = {
  usage: {
    rolling: { status: "ok", percent: 6, resetsAt: "2026-12-31T06:55:54.000Z" },
    weekly: { status: "ok", percent: 14, resetsAt: "2027-01-04T00:00:00.000Z" },
    monthly: { status: "ok", percent: 47, resetsAt: "2027-01-15T03:16:52.000Z" },
  },
};

function setup({ fetchImpl, config, resolve } = {}) {
  let handler = null;
  const ctx = {
    effect(fn) { return fn() },
    webServer: { register(route) { handler = route.handler; return () => {} } },
    credentials: { resolve: resolve || (async () => null) },
  };
  const prev = globalThis.fetch;
  globalThis.fetch = fetchImpl || prev;
  apply(ctx, config);
  return {
    async get(query = "") {
      let status = 0;
      let body = "";
      const res = {
        writeHead(code) { status = code },
        end(text) { body = text },
      };
      await handler({ method: "GET", url: "/api/opencode-go-quota" + query }, res);
      return { status, body: JSON.parse(body) };
    },
    async post() {
      let status = 0;
      let body = "";
      await handler({ method: "POST", url: "/api/opencode-go-quota" }, {
        writeHead(code) { status = code },
        end(text) { body = text },
      });
      return { status, body: JSON.parse(body) };
    },
    restore() { globalThis.fetch = prev },
  };
}

test("parseUsage maps the three windows and tolerates missing fields", () => {
  assert.deepEqual(__internal.parseUsage(SAMPLE).rolling.percent, 6);
  assert.equal(__internal.parseUsage(SAMPLE).monthly.resetsAt, "2027-01-15T03:16:52.000Z");
  assert.deepEqual(__internal.parseUsage({}), { rolling: null, weekly: null, monthly: null });
});

test("keyRefOf defaults to OPENCODE_GO_API_KEY and accepts a custom reference", () => {
  assert.equal(__internal.keyRefOf({}), "OPENCODE_GO_API_KEY");
  assert.equal(__internal.keyRefOf({ apiKeyRef: "MY_GO_KEY" }), "MY_GO_KEY");
});

test("GET returns parsed usage and sends the resolved key upstream", async () => {
  let auth = "";
  const prev = process.env.OPENCODE_GO_API_KEY;
  process.env.OPENCODE_GO_API_KEY = "test-key-123";
  const h = setup({
    fetchImpl: async (url, init) => {
      auth = init.headers.Authorization;
      return { ok: true, status: 200, json: async () => SAMPLE };
    },
  });
  try {
    const res = await h.get("?force=1");
    assert.equal(res.status, 200);
    assert.equal(res.body.rolling.percent, 6);
    assert.equal(res.body.weekly.percent, 14);
    assert.equal(res.body.monthly.percent, 47);
    assert.equal(auth, "Bearer test-key-123");
  } finally {
    h.restore();
    if (prev === undefined) delete process.env.OPENCODE_GO_API_KEY; else process.env.OPENCODE_GO_API_KEY = prev;
  }
});

test("custom apiKeyRef is honoured when resolving the key", async () => {
  let auth = "";
  const prev = process.env.MY_GO_KEY;
  process.env.MY_GO_KEY = "custom-key-456";
  const h = setup({
    config: { apiKeyRef: "MY_GO_KEY" },
    fetchImpl: async (url, init) => {
      auth = init.headers.Authorization;
      return { ok: true, status: 200, json: async () => SAMPLE };
    },
  });
  try {
    const res = await h.get("?force=1");
    assert.equal(res.body.rolling.percent, 6);
    assert.equal(auth, "Bearer custom-key-456");
  } finally {
    h.restore();
    if (prev === undefined) delete process.env.MY_GO_KEY; else process.env.MY_GO_KEY = prev;
  }
});

test("401 from upstream becomes a readable error instead of throwing", async () => {
  const prev = process.env.OPENCODE_GO_API_KEY;
  process.env.OPENCODE_GO_API_KEY = "bad-key";
  const h = setup({
    fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({}) }),
  });
  try {
    const res = await h.get("?force=1");
    assert.equal(res.status, 200);
    assert.match(res.body.error, /401/);
  } finally {
    h.restore();
    if (prev === undefined) delete process.env.OPENCODE_GO_API_KEY; else process.env.OPENCODE_GO_API_KEY = prev;
  }
});

test("results are cached for 60s and force=1 bypasses the cache", async () => {
  const prev = process.env.OPENCODE_GO_API_KEY;
  process.env.OPENCODE_GO_API_KEY = "cache-key";
  let calls = 0;
  const h = setup({
    fetchImpl: async () => {
      calls += 1;
      return { ok: true, status: 200, json: async () => SAMPLE };
    },
  });
  try {
    await h.get("?force=1");
    assert.equal(calls, 1);
    await h.get();
    assert.equal(calls, 1);
    await h.get("?force=1");
    assert.equal(calls, 2);
  } finally {
    h.restore();
    if (prev === undefined) delete process.env.OPENCODE_GO_API_KEY; else process.env.OPENCODE_GO_API_KEY = prev;
  }
});

test("non-GET requests are rejected with 405", async () => {
  const h = setup();
  try {
    const res = await h.post();
    assert.equal(res.status, 405);
  } finally {
    h.restore();
  }
});
