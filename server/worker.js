/* =====================================================================
   Сервер Folio (Cloudflare Workers + база D1)
   - раздаёт сам сайт (папка dist/site, её собирает npm run site);
   - /api/register, /api/login, /api/logout, /api/me — аккаунты;
   - /api/data — коллекция, нотатки и чаты пользователя;
   - /api/master — страница мастера из Wikidata и Википедии: собирается один раз и хранится в общей базе
     (без входа и без лимитов на чтение — изучать можно сколько угодно);
   - /api/ai — ИИ: Claude, если задан секрет ANTHROPIC_API_KEY, иначе бесплатный Workers AI самого Cloudflare
     (привязка AI в wrangler.toml; бесплатно до 10 000 «нейронов» в день на аккаунт).

   Пароль не приходит на сервер: браузер растягивает его (PBKDF2, 310 000 повторов) и присылает
   ключ; сервер хранит только SHA-256 от ключа с солью. Так тяжёлая работа идёт в браузере,
   а сервер укладывается в лимиты бесплатного тарифа Cloudflare.
   ===================================================================== */
import Anthropic from "@anthropic-ai/sdk";
import { wbBuild, wbResolve } from "../src/lib/wikibuild.js";
import { studyPrompt, studyParse, studyCheck } from "../src/lib/study.js";

const COOKIE = "folio_sid";
const SESSION_DAYS = 60;
const MAX_DOC = 1_500_000;          // байт; в D1 строка может быть до 2 МБ
const MAX_PROMPT = 120_000;          // символов во всех сообщениях одного запроса к ИИ
const LOGIN_WINDOW = 15 * 60_000;    // окно для подсчёта неудачных входов
const LOGIN_TRIES = 10;
const LOGIN_TRIES_ALL = 100;
const REG_LIMIT = 5;                 // новых аккаунтов в час с одного адреса
const MASTER_TTL = 60 * 86_400_000;  // страницы мастеров обновляются из источников раз в 60 дней
const NAME_TTL = 7 * 86_400_000;
// модели, у которых есть резервная модель на сервере Anthropic (если основная откажется отвечать)
const FALLBACK_MODELS = /^claude-(opus-5|opus-5-5|sonnet-5-5|fable-5)/;

const SYSTEM = `You are the study assistant of Folio, an educational website where people learn about painters, writers and composers one at a time.
Follow the formatting instructions in each request exactly. When a request asks for JSON, reply with the JSON object only: no code fences, no text before or after it.`;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    // файл подтверждения Google Search Console (имя — в GOOGLE_VERIFY_FILE): отдаётся как есть, без перенаправлений
    if (env.GOOGLE_VERIFY_FILE && url.pathname === "/" + env.GOOGLE_VERIFY_FILE)
      return new Response("google-site-verification: " + env.GOOGLE_VERIFY_FILE, { headers: { "content-type": "text/html; charset=utf-8" } });
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    try {
      return await route(req, env, ctx, url);
    } catch (e) {
      console.error(e);
      return json({ error: "server" }, 500);
    }
  },
};

async function route(req, env, ctx, url) {
  const p = url.pathname, m = req.method;
  // защита от подделки запросов с чужих сайтов: изменяющие запросы принимаются только со своего адреса
  if (m !== "GET") {
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return json({ error: "origin" }, 403);
    if (!(req.headers.get("content-type") || "").includes("application/json")) return json({ error: "type" }, 415);
  }
  if (p === "/api/me" && m === "GET") {
    const user = await currentUser(req, env);
    return json({ user: user ? { email: user.email } : null, invite: !!env.INVITE_CODE, ai: !!(env.ANTHROPIC_API_KEY || env.AI) });
  }
  if (p === "/api/master" && m === "GET") return master(req, env, ctx, url);
  if (p === "/api/study" && m === "GET") return study(req, env, url);
  if (p === "/api/register" && m === "POST") return register(req, env);
  if (p === "/api/login" && m === "POST") return login(req, env, ctx);
  if (p === "/api/logout" && m === "POST") return logout(req, env);

  const user = await currentUser(req, env);
  if (!user) return json({ error: "auth" }, 401);
  if (p === "/api/data" && m === "GET") return getData(env, user, url);
  if (p === "/api/data" && m === "PUT") return putData(req, env, user);
  if (p === "/api/ai" && m === "POST") return ai(req, env, user);
  return json({ error: "not_found" }, 404);
}

/* ---------- аккаунты ---------- */
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const KEYHEX = /^[0-9a-f]{64}$/;

async function register(req, env) {
  const b = await body(req);
  if (typeof b.email !== "string" || typeof b.key !== "string") return json({ error: "email" }, 400);
  const email = b.email.trim().toLowerCase(), key = b.key;
  if (!EMAIL.test(email)) return json({ error: "email" }, 400);
  if (!KEYHEX.test(key)) return json({ error: "key" }, 400);
  // не больше REG_LIMIT новых аккаунтов в час с одного адреса (защита от массовой регистрации ради бесплатного ИИ)
  const regKey = "reg|" + ip(req), hourAgo = Date.now() - 3_600_000;
  if ((await env.DB.prepare("SELECT COUNT(*) AS n FROM attempts WHERE k=? AND ts>?").bind(regKey, hourAgo).first("n")) >= REG_LIMIT) return json({ error: "many" }, 429);
  if (env.INVITE_CODE && String(b.invite || "").trim() !== env.INVITE_CODE) return json({ error: "invite" }, 403);
  const salt = randomHex(16), id = crypto.randomUUID();
  try {
    await env.DB.prepare("INSERT INTO users(id,email,salt,hash,created) VALUES(?,?,?,?,?)")
      .bind(id, email, salt, await sha256(salt + key), Date.now()).run();
  } catch (e) {
    if (String(e?.message || e).includes("UNIQUE")) return json({ error: "exists" }, 409);
    throw e;
  }
  await env.DB.prepare("INSERT INTO attempts(k,ts) VALUES(?,?)").bind(regKey, Date.now()).run();
  return withSession(env, id, { user: { email } });
}

async function login(req, env, ctx) {
  const b = await body(req);
  const email = String(typeof b.email === "string" ? b.email : "").trim().toLowerCase(), key = String(typeof b.key === "string" ? b.key : "");
  const since = Date.now() - LOGIN_WINDOW;
  // перебор: 10 неудачных попыток с одного адреса к одной почте за 15 минут, и 100 со всех адресов —
  // так чужой перебор не запирает владельца, если тот входит из другого места
  const one = email + "|" + ip(req);
  const [mine, all] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS n FROM attempts WHERE k=? AND ts>?").bind(one, since).first("n"),
    env.DB.prepare("SELECT COUNT(*) AS n FROM attempts WHERE k LIKE ? AND ts>?").bind(email.replace(/[%_|]/g, "") + "|%", since).first("n"),
  ]);
  if (mine >= LOGIN_TRIES || all >= LOGIN_TRIES_ALL) return json({ error: "many" }, 429);
  const u = KEYHEX.test(key) ? await env.DB.prepare("SELECT id,salt,hash FROM users WHERE email=?").bind(email).first() : null;
  if (!u || !(await sameHex(await sha256(u.salt + key), u.hash))) {
    await env.DB.prepare("INSERT INTO attempts(k,ts) VALUES(?,?)").bind(one, Date.now()).run();
    // старые записи о попытках иногда подчищаем
    if (Math.random() < 0.05) ctx.waitUntil(env.DB.prepare("DELETE FROM attempts WHERE ts<?").bind(Date.now() - 86_400_000).run());
    return json({ error: "bad" }, 401);
  }
  return withSession(env, u.id, { user: { email } });
}

async function logout(req, env) {
  const tok = cookie(req, COOKIE);
  if (tok) await env.DB.prepare("DELETE FROM sessions WHERE token=?").bind(await sha256(tok)).run();
  return json({ ok: true }, 200, { "set-cookie": `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
}

async function withSession(env, userId, payload) {
  const tok = randomHex(32), maxAge = SESSION_DAYS * 86_400;
  await env.DB.prepare("INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)")
    .bind(await sha256(tok), userId, Date.now() + maxAge * 1000).run();
  return json(payload, 200, { "set-cookie": `${COOKIE}=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}` });
}

async function currentUser(req, env) {
  const tok = cookie(req, COOKIE);
  if (!tok || !/^[0-9a-f]{64}$/.test(tok)) return null;
  return env.DB.prepare("SELECT u.id,u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?")
    .bind(await sha256(tok), Date.now()).first();
}

/* ---------- данные пользователя ---------- */
async function getData(env, user, url) {
  const row = await env.DB.prepare("SELECT data,updated FROM docs WHERE user_id=?").bind(user.id).first();
  if (!row) return json({ data: null, updated: 0 });
  const since = Number(url.searchParams.get("since") || 0);
  if (since && row.updated <= since) return json({ same: true, updated: row.updated });
  return json({ data: JSON.parse(row.data), updated: row.updated });
}

async function putData(req, env, user) {
  const text = await req.text();
  // лимит — в байтах (строка в D1 до 2 МБ): кириллица занимает 2 байта на букву
  if (text.length > MAX_DOC || new TextEncoder().encode(text).length > MAX_DOC) return json({ error: "too_big" }, 413);
  let doc;
  try { doc = JSON.parse(text) } catch { return json({ error: "json" }, 400) }
  if (!doc || typeof doc !== "object" || !Array.isArray(doc.pages)) return json({ error: "shape" }, 400);
  const updated = Date.now();
  await env.DB.prepare("INSERT INTO docs(user_id,data,updated) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data, updated=excluded.updated")
    .bind(user.id, text, updated).run();
  return json({ updated });
}

/* ---------- страницы мастеров: общая база ---------- */
async function master(req, env, ctx, url) {
  const lang = url.searchParams.get("lang"), d = url.searchParams.get("d");
  if (!["ru", "uk", "en"].includes(lang)) return json({ error: "lang" }, 400);
  const disc = ["art", "lit", "music"].includes(d) ? d : undefined;
  const ua = `FolioStudySite/1.0 (${url.origin}; educational, non-commercial)`;
  // только для локальной проверки: DEV_FETCH_RELAY в .dev.vars пускает запросы к Wikimedia через посредника
  const fetchFn = env.DEV_FETCH_RELAY ? (u, o) => fetch(env.DEV_FETCH_RELAY + "/" + u, o) : fetch;
  const day = new Date().toISOString().slice(0, 10), ip = req.headers.get("cf-connecting-ip") || "local";
  // новые сборки ходят в Wikimedia — их число с одного адреса ограничено; готовые страницы отдаются без ограничений
  const allowBuild = async () => (await bump(env, "ip:" + ip, day)) <= Number(env.BUILD_DAILY_LIMIT || 500);

  let q = url.searchParams.get("q");
  if (q && !/^Q\d{1,12}$/.test(q)) return json({ error: "q" }, 400);
  if (!q) {
    const name = String(url.searchParams.get("name") || "").trim().slice(0, 120);
    if (!name) return json({ error: "name" }, 400);
    const k = lang + ":" + name.toLowerCase();
    const hit = await env.DB.prepare("SELECT q,disc,updated FROM names WHERE k=?").bind(k).first();
    if (hit && Date.now() - hit.updated < NAME_TTL) {
      if (!hit.q) return json({ error: "not_found" }, 404);
      q = hit.q;
    } else {
      if (!(await allowBuild())) return json({ error: "limit_build" }, 429);
      const r = await wbResolve({ name, lang, ua, fetchFn });
      await env.DB.prepare("INSERT INTO names(k,q,disc,updated) VALUES(?,?,?,?) ON CONFLICT(k) DO UPDATE SET q=excluded.q, disc=excluded.disc, updated=excluded.updated")
        .bind(k, r?.q || null, r?.d || null, Date.now()).run();
      if (!r) return json({ error: "not_found" }, 404);
      q = r.q;
    }
  }

  const row = await env.DB.prepare("SELECT data,updated FROM masters WHERE q=? AND lang=?").bind(q, lang).first();
  const build = async () => {
    const data = await wbBuild({ q, lang, disc, ua, fetchFn });
    if (data) await env.DB.prepare("INSERT INTO masters(q,lang,data,updated) VALUES(?,?,?,?) ON CONFLICT(q,lang) DO UPDATE SET data=excluded.data, updated=excluded.updated")
      .bind(q, lang, JSON.stringify(data), Date.now()).run();
    return data;
  };
  const cached = (data, h = {}) => json({ data }, 200, { "cache-control": "public, max-age=3600", ...h });
  if (row) {
    // устарела — отдаём сохранённую сразу, а свежую собираем в фоне
    if (Date.now() - row.updated > MASTER_TTL) ctx.waitUntil(build().catch(() => {}));
    return cached(JSON.parse(row.data), { "x-folio-cache": "hit" });
  }
  if (!(await allowBuild())) return json({ error: "limit_build" }, 429);
  let data;
  try { data = await build() } catch (e) { console.error("wikibuild", q, e.message); return json({ error: "source" }, 502) }
  if (!data) return json({ error: "not_found" }, 404);
  return cached(data, { "x-folio-cache": "miss" });
}

/* ---------- конспект мастера: биография своими словами вместо копии статьи ----------
   Пишется один раз (Claude, если есть ключ, иначе Workers AI) и дальше отдаётся всем из базы.
   Новых конспектов в день — не больше STUDY_DAILY_LIMIT (бесплатные «нейроны» Cloudflare делятся с чатом). */
async function study(req, env, url) {
  const q = url.searchParams.get("q") || "", lang = url.searchParams.get("lang");
  if (!/^Q\d{1,10}$/.test(q)) return json({ error: "q" }, 400);
  if (!["ru", "uk", "en"].includes(lang)) return json({ error: "lang" }, 400);
  const row = await env.DB.prepare("SELECT data FROM study WHERE q=? AND lang=?").bind(q, lang).first();
  if (row) return json({ data: JSON.parse(row.data) }, 200, { "cache-control": "public, max-age=3600" });
  if (url.searchParams.get("cached")) return json({ error: "none" }, 404);
  if (!env.ANTHROPIC_API_KEY && !env.AI) return json({ error: "ai_off" }, 503);
  const page = await sourcePage(env, url, q, lang);
  if (!page) return json({ error: "not_found" }, 404);
  const day = new Date().toISOString().slice(0, 10);
  if ((await bump(env, "study:" + ip(req), day)) > Number(env.STUDY_IP_LIMIT || 40)) return json({ error: "limit" }, 429);
  if ((await bump(env, "study:*", day)) > Number(env.STUDY_DAILY_LIMIT || 80)) return json({ error: "limit" }, 429);
  const ua = `FolioStudySite/1.0 (${url.origin}; educational, non-commercial)`;
  const source = (await wikiText(page.wiki, ua)) || (page.bio || []).join("\n\n");
  const prompt = studyPrompt({ name: page.name, years: page.years, country: page.country, movement: page.movement, disc: page.disc, lang, source, facts: page.facts, works: page.works });
  let out = null, model = "";
  for (let i = 0; i < 2 && !out; i++) {
    try { const r = await studyLLM(env, prompt, i); model = r.model; out = studyCheck(studyParse(r.text), source, lang); }
    catch (e) { console.error("study", q, lang, e?.message || e); if (/neuron|quota|4006|429/i.test(String(e?.message))) return json({ error: "limit" }, 429); }
  }
  if (!out) return json({ error: "ai" }, 502);
  await env.DB.prepare("INSERT INTO study(q,lang,data,model,created) VALUES(?,?,?,?,?) ON CONFLICT(q,lang) DO UPDATE SET data=excluded.data, model=excluded.model, created=excluded.created")
    .bind(q, lang, JSON.stringify(out), model, Date.now()).run();
  return json({ data: out });
}
// страница-источник: из заранее собранных (файлы сайта) или из общей базы мастеров
async function sourcePage(env, url, q, lang) {
  try {
    const r = await env.ASSETS.fetch(new Request(new URL(`/data/pages/${lang}/${Number(q.slice(1)) % 64}.json`, url.origin)));
    if (r.ok) { const p = (await r.json())[q]; if (p) return p; }
  } catch {}
  const row = await env.DB.prepare("SELECT data FROM masters WHERE q=? AND lang=?").bind(q, lang).first();
  return row ? JSON.parse(row.data) : null;
}
// текст статьи (начало, до 6000 знаков) — только как источник фактов для конспекта
async function wikiText(wiki, ua) {
  const m = String(wiki?.url || "").match(/^https:\/\/([a-z-]{2,12})\.wikipedia\.org\/wiki\/(.+)$/);
  if (!m) return "";
  const api = `https://${m[1]}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=extracts&explaintext=1&exchars=6000&redirects=1&titles=${m[2]}`;
  try {
    const r = await fetch(api, { headers: { "user-agent": ua } });
    if (!r.ok) return "";
    return (await r.json())?.query?.pages?.[0]?.extract || "";
  } catch { return "" }
}
async function studyLLM(env, prompt, attempt) {
  if (env.ANTHROPIC_API_KEY) {
    const model = env.STUDY_MODEL || "claude-haiku-5-5";
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined, maxRetries: 1 });
    const msg = await client.messages.create({ model, max_tokens: 2500, messages: [{ role: "user", content: prompt }] });
    return { model, text: msg.content.filter((c) => c.type === "text").map((c) => c.text).join("") };
  }
  const models = (env.WORKERS_AI_MODEL ? [env.WORKERS_AI_MODEL] : []).concat(WAI_MODELS);
  let last;
  for (const model of [...new Set(models)]) {
    try {
      const out = await env.AI.run(model, { messages: [{ role: "user", content: prompt }], max_tokens: 1800, temperature: attempt ? 0.7 : 0.35 });
      return { model, text: waiText(out) };
    } catch (e) { last = e; if (/neuron|quota|4006|429/i.test(String(e?.message))) throw e; }
  }
  throw last;
}

/* ---------- ИИ ---------- */
async function ai(req, env, user) {
  if (!env.ANTHROPIC_API_KEY && !env.AI) return json({ error: "ai_off" }, 503);
  const b = await body(req);
  const msgs = Array.isArray(b.messages) ? b.messages : [];
  if (!msgs.length || msgs.length > 40 || msgs[0].role !== "user") return json({ error: "messages" }, 400);
  let size = 0;
  const messages = [];
  for (const x of msgs) {
    if (!["user", "assistant"].includes(x?.role) || typeof x.content !== "string" || !x.content) return json({ error: "messages" }, 400);
    size += x.content.length;
    messages.push({ role: x.role, content: x.content });
  }
  if (size > MAX_PROMPT) return json({ error: "too_big" }, 413);

  // лимиты: на человека в день и на весь сайт в день (защита от больших счетов)
  const day = new Date().toISOString().slice(0, 10);
  const perUser = await bump(env, user.id, day), all = await bump(env, "*", day);
  if (perUser > Number(env.AI_DAILY_LIMIT || 100) || all > Number(env.AI_GLOBAL_DAILY_LIMIT || 1000)) return json({ error: "limit" }, 429);

  const quick = b.tier === "quick";
  if (!env.ANTHROPIC_API_KEY) return workersAI(env, messages, quick, !!b.stream);
  const model = env.AI_MODEL || "claude-opus-5-5";
  const params = {
    model,
    max_tokens: quick ? 8000 : 16000,
    system: SYSTEM,
    messages,
    output_config: { effort: quick ? "low" : "medium" },
  };
  // если модель откажется отвечать по правилам безопасности, сервер Anthropic сам повторит запрос на резервной
  if (FALLBACK_MODELS.test(model)) Object.assign(params, { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined, maxRetries: 1 });
  try {
    if (b.stream) {
      // поток событий от Anthropic передаётся в браузер как есть — сервер его не разбирает (почти не тратит процессор)
      const res = await client.beta.messages.create({ ...params, stream: true }).asResponse();
      return new Response(res.body, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" } });
    }
    const msg = await client.beta.messages.create(params);
    if (msg.stop_reason === "refusal") return json({ error: "refusal" }, 422);
    const text = msg.content.filter((c) => c.type === "text").map((c) => c.text).join("");
    return json({ text, stop: msg.stop_reason });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "busy" }, 503);
    if (e instanceof Anthropic.AuthenticationError) { console.error("ANTHROPIC_API_KEY отклонён"); return json({ error: "ai_key" }, 500) }
    if (e instanceof Anthropic.APIError) { console.error("Anthropic", e.status, e.message); return json({ error: "ai" }, 502) }
    throw e;
  }
}

/* ---------- бесплатный ИИ Cloudflare (Workers AI), пока нет ключа Claude ----------
   Ответ отдаётся в том же формате, что у Claude, — браузеру всё равно, кто отвечает. */
const WAI_MODELS = ["@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-3.1-8b-instruct-fast"];
const WAI_SYSTEM = SYSTEM + `
Always answer in the same language as the request (Russian, Ukrainian or English). Be accurate: if you are not sure about a fact, say so instead of inventing it.`;

async function workersAI(env, messages, quick, stream) {
  const models = (env.WORKERS_AI_MODEL ? [env.WORKERS_AI_MODEL] : []).concat(WAI_MODELS);
  const input = { messages: [{ role: "system", content: WAI_SYSTEM }, ...messages], max_tokens: quick ? 2048 : 4096, temperature: 0.4 };
  let last;
  for (const model of [...new Set(models)]) {
    try {
      const out = await env.AI.run(model, { ...input, stream });
      if (!stream) return json({ text: waiText(out), stop: "end_turn" });
      return new Response(toClaudeStream(out), { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" } });
    } catch (e) {
      last = e;
      console.error("Workers AI", model, e?.message || e);
      if (/neuron|quota|daily|limit|429|4006/i.test(String(e?.message))) return json({ error: "busy" }, 503);
    }
  }
  return json({ error: "ai" }, 502);
}
function waiText(out) {
  if (typeof out === "string") return out;
  const r = out?.response ?? out?.choices?.[0]?.message?.content ?? "";
  return typeof r === "string" ? r : typeof r === "number" ? String(r) : JSON.stringify(r);
}
// поток Workers AI («data: {"response":"…"}» или формат OpenAI) → события как у Claude
function toClaudeStream(src) {
  const enc = new TextEncoder(), dec = new TextDecoder();
  const ev = (o) => enc.encode(`event: ${o.type}\ndata: ${JSON.stringify(o)}\n\n`);
  let buf = "";
  return src.pipeThrough(new TransformStream({
    start(c) {
      c.enqueue(ev({ type: "message_start", message: { role: "assistant", content: [] } }));
      c.enqueue(ev({ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }));
    },
    transform(chunk, c) {
      buf += dec.decode(chunk, { stream: true });
      let k;
      while ((k = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, k).trim(); buf = buf.slice(k + 1);
        if (!line.startsWith("data:")) continue;
        const d = line.slice(5).trim();
        if (!d || d === "[DONE]") continue;
        let o; try { o = JSON.parse(d) } catch { continue }
        // у некоторых моделей числа приходят числом, а не строкой ({"response":1503}) — их тоже берём
        const r = o.response ?? o.choices?.[0]?.delta?.content;
        const t = r == null ? "" : typeof r === "string" ? r : typeof r === "number" ? String(r) : "";
        if (t) c.enqueue(ev({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: t } }));
      }
    },
    flush(c) {
      c.enqueue(ev({ type: "content_block_stop", index: 0 }));
      c.enqueue(ev({ type: "message_delta", delta: { stop_reason: "end_turn" } }));
      c.enqueue(ev({ type: "message_stop" }));
    },
  }));
}

async function bump(env, who, day) {
  return env.DB.prepare("INSERT INTO usage(user_id,day,n) VALUES(?,?,1) ON CONFLICT(user_id,day) DO UPDATE SET n=n+1 RETURNING n")
    .bind(who, day).first("n");
}

/* ---------- мелочи ---------- */
// адрес для ограничений частоты — подсеть (IPv4 /24, IPv6 /48): иначе лимит обходится сменой адреса внутри пула
function ip(req) {
  const a = req.headers.get("cf-connecting-ip") || "0";
  return a.includes(":") ? a.split(":").slice(0, 3).join(":") + "::/48" : a.split(".").slice(0, 3).join(".") + ".0/24";
}
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });
}
async function body(req) {
  try { return await req.json() } catch { return {} }
}
function cookie(req, name) {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return m ? m[1] : null;
}
function randomHex(bytes) {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function sha256(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function sameHex(a, b) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  if (x.length !== y.length) return false;
  return crypto.subtle.timingSafeEqual ? crypto.subtle.timingSafeEqual(x, y) : a === b;
}
