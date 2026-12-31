import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const name = "opencode-go-quota";
export const inject = ["webServer", "credentials"];

const USAGE_URL = "https://opencode.ai/inference/go/v1/usage";
const CACHE_TTL_MS = 60_000;
const DEFAULT_KEY_REF = "OPENCODE_GO_API_KEY";

let cached = null;

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function readLocalKey() {
  if (process.env.OPENCODE_GO_API_KEY) return process.env.OPENCODE_GO_API_KEY;

  const home = os.homedir();
  const stateDirs = [
    process.env.CODEXPP_STATE_DIR,
    path.join(home, ".codex-session-delete"),
    path.join(process.env.LOCALAPPDATA || "", "Codex++"),
    path.join(process.env.APPDATA || "", "Codex++"),
  ].filter(Boolean);
  for (const dir of stateDirs) {
    const key = readJson(path.join(dir, "settings.json"))?.relayApiKey;
    if (key) return key;
  }

  try {
    const match = fs.readFileSync(path.join(home, ".codex", "config.toml"), "utf8")
      .match(/experimental_bearer_token\s*=\s*["']([^"']+)["']/);
    if (match) return match[1];
  } catch {}

  const authFiles = [
    path.join(home, ".local", "share", "opencode", "auth.json"),
    path.join(process.env.LOCALAPPDATA || "", "share", "opencode", "auth.json"),
  ];
  for (const file of authFiles) {
    const auth = readJson(file);
    const key = auth?.["opencode-go"]?.key || auth?.opencode?.key;
    if (key) return key;
  }
  return "";
}

function keyRefOf(config) {
  return typeof config?.apiKeyRef === "string" && config.apiKeyRef.trim() ? config.apiKeyRef.trim() : DEFAULT_KEY_REF;
}

async function resolveKey(ctx, config) {
  const refName = keyRefOf(config);
  try {
    const { credentialRef } = await import("@deepseek-ai/dsh-credentials");
    const cred = await ctx.credentials?.resolve(credentialRef(refName));
    if (cred?.value) return cred.value;
  } catch {}
  if (process.env[refName]) return process.env[refName];
  return readLocalKey();
}

function parseUsage(json) {
  const usage = json?.usage || {};
  return {
    rolling: usage.rolling ?? null,
    weekly: usage.weekly ?? null,
    monthly: usage.monthly ?? null,
  };
}

async function fetchUsage(key) {
  const res = await fetch(USAGE_URL, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 401) return { error: "密钥无效（401）" };
  if (res.status === 403) return { error: "无 Go 订阅权限（403）" };
  if (!res.ok) return { error: `额度接口返回 ${res.status}` };
  return parseUsage(await res.json());
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(JSON.stringify(body));
}

export function apply(ctx, config) {
  ctx.effect(() =>
    ctx.webServer.register({
      kind: "exact",
      path: "/api/opencode-go-quota",
      handler: async (req, res) => {
        if (req.method !== "GET") {
          sendJson(res, 405, { error: "GET only" });
          return;
        }
        const url = new URL(req.url ?? "/", "http://localhost");
        const force = url.searchParams.has("force");
        const now = Date.now();
        if (!force && cached && now - cached.at < CACHE_TTL_MS) {
          sendJson(res, 200, cached.data);
          return;
        }

        const key = await resolveKey(ctx, config);
        const data = key ? await fetchUsage(key) : { error: "未找到 OpenCode Go 密钥" };
        if (!data.error) cached = { at: now, data };
        sendJson(res, 200, data);
      },
    }),
  );
}

export const __internal = { parseUsage, keyRefOf };
