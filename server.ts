// Pam — a lean, API-first, audio-only walkie-talkie agent on Claude.
//
// Two ways to authenticate, both in `Authorization: Bearer <token>` (or `x-api-key`):
//   - Bring your own key: the token is the caller's Anthropic API key (sk-ant-…).
//     The server never stores it; it only keeps a short in-memory log per key hash.
//   - Self-host mode: when ANTHROPIC_API_KEY and PAM_ACCESS_CODE are both set, the
//     token can be the access code instead, and the server uses its own key.
//
// Run: node server.ts   (Node >= 23.6 strips TypeScript types natively)

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import Anthropic from "@anthropic-ai/sdk";

// `||` so that blank lines in .env fall back to the defaults.
const PORT = Number(process.env.PORT || 8787);
const MODEL = process.env.PAM_MODEL?.trim() || "claude-opus-5-5";
const DONATE_URL = process.env.DONATE_URL?.trim() || "";
const PUBLIC_DIR = join(import.meta.dirname, "public");

// Self-host mode needs both: a key alone would let anyone who finds the URL spend it.
const SERVER_KEY = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
const ACCESS_CODE = process.env.PAM_ACCESS_CODE?.trim() ?? "";
const SELF_HOST = Boolean(SERVER_KEY && ACCESS_CODE);
if (ACCESS_CODE && ACCESS_CODE.length < 8) {
  console.error("PAM_ACCESS_CODE must be at least 8 characters.");
  process.exit(1);
}
if (SERVER_KEY && !ACCESS_CODE) {
  console.warn("ANTHROPIC_API_KEY is set but PAM_ACCESS_CODE is not: ignoring the key. Callers must bring their own.");
}
if (ACCESS_CODE && !SERVER_KEY) {
  console.warn("PAM_ACCESS_CODE is set but ANTHROPIC_API_KEY is not: self-host mode is off.");
}

const MAX_BODY_BYTES = 16 * 1024;     // one spoken turn is small
const MAX_TEXT_CHARS = 4000;
const MAX_TURNS_PER_SESSION = 20;     // then the channel resets
const SESSION_TTL_MS = 30 * 60_000;   // idle channels expire after 30 min
const LOG_LIMIT_PER_USER = 200;

// ---------- in-memory state ----------

type Session = {
  owner: string;
  messages: Anthropic.Beta.BetaMessageParam[];
  turns: number;
  touched: number;
};
type LogEntry = {
  at: string;
  session_id: string;
  heard: string;
  said: string;
  model: string;
  ms: number;
  status: "ok" | "refused" | "error";
};

const sessions = new Map<string, Session>();
const logs = new Map<string, LogEntry[]>();

setInterval(() => {
  const now = Date.now();
  for (const [id, s] of sessions) if (now - s.touched > SESSION_TTL_MS) sessions.delete(id);
  for (const [ip, f] of failures) if (now > f.until) failures.delete(ip);
}, 60_000).unref();

// A stable, non-reversible id for a key, so each user only sees their own log.
const ownerOf = (key: string) => createHash("sha256").update(key).digest("hex").slice(0, 16);

function addLog(owner: string, entry: LogEntry) {
  const list = logs.get(owner) ?? [];
  list.push(entry);
  if (list.length > LOG_LIMIT_PER_USER) list.splice(0, list.length - LOG_LIMIT_PER_USER);
  logs.set(owner, list);
}

// ---------- the agent ----------

function systemPrompt(persona: string, sayOver: boolean) {
  return [
    "You are Pam, a voice assistant on a walkie-talkie channel.",
    "Everything you write is read aloud by a text-to-speech voice, so:",
    "- Reply in one to three short spoken sentences unless asked for more.",
    "- Plain words only: no markdown, lists, headings, emoji, URLs or code.",
    "- Spell out symbols and numbers the way a person would say them.",
    "- The user's words come from speech recognition and may contain mistakes; infer the intended meaning.",
    sayOver ? 'End every reply with the word "Over."' : "",
    persona ? `\nOperator persona instructions:\n${persona}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

async function talk(apiKey: string, owner: string, body: any) {
  const text = String(body.text ?? "").trim();
  if (!text) throw new HttpError(400, "`text` is required.");
  if (text.length > MAX_TEXT_CHARS) throw new HttpError(413, `\`text\` is over ${MAX_TEXT_CHARS} characters.`);
  const persona = String(body.persona ?? "").slice(0, 2000);
  const sayOver = body.say_over !== false;

  let sessionId = typeof body.session_id === "string" ? body.session_id : "";
  let session = sessionId ? sessions.get(sessionId) : undefined;
  if (session && session.owner !== owner) session = undefined; // never cross keys
  if (!session || session.turns >= MAX_TURNS_PER_SESSION) {
    sessionId = randomUUID();
    session = { owner, messages: [], turns: 0, touched: Date.now() };
    sessions.set(sessionId, session);
  }

  const started = Date.now();
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 60_000 });
  const messages: Anthropic.Beta.BetaMessageParam[] = [...session.messages, { role: "user", content: text }];

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4096,
      system: systemPrompt(persona, sayOver),
      messages,
      output_config: { effort: "low" },          // walkie-talkie: fast and short
      cache_control: { type: "ephemeral" },       // cheaper follow-up turns for the user
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",                       // a refusal re-runs on a suitable fallback model
    });

    const refused = response.stop_reason === "refusal";
    const said = refused
      ? "Sorry, I can't help with that one." + (sayOver ? " Over." : "")
      : response.content
          .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
          .map((b) => b.text)
          .join(" ")
          .trim();

    // Append-only history: keep the full content (thinking/fallback blocks included).
    if (!refused) {
      session.messages = [...messages, { role: "assistant", content: response.content as any }];
      session.turns++;
    }
    session.touched = Date.now();

    const entry: LogEntry = {
      at: new Date().toISOString(),
      session_id: sessionId,
      heard: text,
      said,
      model: response.model,
      ms: Date.now() - started,
      status: refused ? "refused" : "ok",
    };
    addLog(owner, entry);
    return { session_id: sessionId, reply: said, model: response.model, refused, ms: entry.ms };
  } catch (err) {
    addLog(owner, {
      at: new Date().toISOString(), session_id: sessionId, heard: text, said: "",
      model: MODEL, ms: Date.now() - started, status: "error",
    });
    throw toHttpError(err);
  }
}

// ---------- http plumbing ----------

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function toHttpError(err: unknown): HttpError {
  if (err instanceof HttpError) return err;
  if (err instanceof Anthropic.AuthenticationError) return new HttpError(401, "Anthropic rejected that API key.");
  if (err instanceof Anthropic.PermissionDeniedError) return new HttpError(403, "That API key can't use this model.");
  if (err instanceof Anthropic.RateLimitError) return new HttpError(429, "Rate limited by Anthropic. Try again shortly.");
  if (err instanceof Anthropic.BadRequestError) return new HttpError(400, `Anthropic: ${err.message}`);
  if (err instanceof Anthropic.APIConnectionError) return new HttpError(502, "Couldn't reach Anthropic.");
  if (err instanceof Anthropic.APIError) return new HttpError(502, `Anthropic error ${err.status ?? ""}`.trim());
  console.error(err);
  return new HttpError(500, "Internal error.");
}

// Wrong access codes: at most 10 per IP per 15 minutes, so the code can't be guessed.
const failures = new Map<string, { count: number; until: number }>();
const FAIL_LIMIT = 10, FAIL_WINDOW_MS = 15 * 60_000;
const clientIp = (req: IncomingMessage) =>
  String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || req.socket.remoteAddress || "?";

const sameSecret = (a: string, b: string) => {
  const x = createHash("sha256").update(a).digest(), y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
};

type Auth = { apiKey: string; owner: string; via: "own-key" | "access-code" };

function authFrom(req: IncomingMessage): Auth {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : String(req.headers["x-api-key"] ?? "").trim();
  if (!token) {
    throw new HttpError(401, SELF_HOST
      ? "Send the access code (or your own Anthropic API key) as `Authorization: Bearer <token>`."
      : "Send your Anthropic API key as `Authorization: Bearer <key>` or `x-api-key`.");
  }
  if (token.startsWith("sk-ant-")) return { apiKey: token, owner: ownerOf(token), via: "own-key" };

  if (SELF_HOST) {
    const ip = clientIp(req), f = failures.get(ip);
    if (f && f.count >= FAIL_LIMIT && Date.now() < f.until) throw new HttpError(429, "Too many wrong codes. Try again later.");
    if (sameSecret(token, ACCESS_CODE)) {
      failures.delete(ip);
      return { apiKey: SERVER_KEY, owner: "self-host", via: "access-code" };
    }
    const next = f && Date.now() < f.until ? f.count + 1 : 1;
    failures.set(ip, { count: next, until: Date.now() + FAIL_WINDOW_MS });
    throw new HttpError(401, "Wrong access code.");
  }
  throw new HttpError(401, "That doesn't look like an Anthropic API key (they start with sk-ant-).");
}

// Free check that the credentials work and can use the model: the Models API isn't billed.
async function check(auth: Auth) {
  const client = new Anthropic({ apiKey: auth.apiKey, maxRetries: 1, timeout: 15_000 });
  try {
    const model = await client.models.retrieve(MODEL);
    return { ok: true, via: auth.via, model: model.id };
  } catch (err) {
    if (err instanceof Anthropic.NotFoundError) throw new HttpError(403, `This key can't use ${MODEL}.`);
    throw toHttpError(err);
  }
}

async function readJson(req: IncomingMessage): Promise<any> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, "Body too large.");
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "Body must be JSON.");
  }
}

function send(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
};

async function serveStatic(path: string, res: ServerResponse) {
  const rel = normalize(path === "/" ? "/index.html" : path).replace(/^(\.\.[/\\])+/, "");
  const file = join(PUBLIC_DIR, rel);
  if (!file.startsWith(PUBLIC_DIR)) return send(res, 404, { error: "Not found." });
  try {
    const data = await readFile(file);
    res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" });
    res.end(data);
  } catch {
    send(res, 404, { error: "Not found." });
  }
}

const server = createServer(async (req, res) => {
  // Open CORS: this is an API meant to be called from other apps. Keys travel per request.
  res.setHeader("access-control-allow-origin", "*");
  res.setHeader("access-control-allow-headers", "authorization, x-api-key, content-type");
  res.setHeader("access-control-allow-methods", "GET, POST, DELETE, OPTIONS");
  if (req.method === "OPTIONS") return res.writeHead(204).end();

  const url = new URL(req.url ?? "/", "http://localhost");
  const route = `${req.method} ${url.pathname}`;

  try {
    switch (route) {
      case "GET /health":
        return send(res, 200, { ok: true, model: MODEL });

      case "GET /v1/config":
        return send(res, 200, { model: MODEL, mode: SELF_HOST ? "self-host" : "byok", donate_url: DONATE_URL || null });

      case "POST /v1/check":
        return send(res, 200, await check(authFrom(req)));

      case "POST /v1/talk": {
        const { apiKey, owner } = authFrom(req);
        const body = await readJson(req);
        return send(res, 200, await talk(apiKey, owner, body));
      }

      case "GET /v1/log": {
        const { owner } = authFrom(req);
        const limit = Math.min(Number(url.searchParams.get("limit") ?? 50) || 50, LOG_LIMIT_PER_USER);
        return send(res, 200, { entries: (logs.get(owner) ?? []).slice(-limit).reverse() });
      }

      case "DELETE /v1/log": {
        const { owner } = authFrom(req);
        logs.delete(owner);
        for (const [id, s] of sessions) if (s.owner === owner) sessions.delete(id);
        return send(res, 200, { ok: true });
      }

      default:
        if (req.method === "GET" && !url.pathname.startsWith("/v1/")) return serveStatic(url.pathname, res);
        return send(res, 404, { error: "Not found." });
    }
  } catch (err) {
    const e = toHttpError(err);
    return send(res, e.status, { error: e.message });
  }
});

server.listen(PORT, () =>
  console.log(`Pam listening on http://localhost:${PORT}  (model: ${MODEL}, mode: ${SELF_HOST ? "self-host" : "bring your own key"})`));
