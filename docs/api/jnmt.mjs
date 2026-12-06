// Vercel function behind horonomos.com/jnmt: mails one question to the owner.
// Needs RESEND_API_KEY and JNMT_TO_EMAIL in the Vercel project. Nothing is
// stored and the question is never logged (the writers are minors).

const LIMITS = { name: 60, klass: 30, contact: 100, message: 2000 };
const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const REPLY_LANGS = { ko: "한국어", en: "English", vi: "Tiếng Việt", ru: "Русский", mn: "Монгол", si: "සිංහල", km: "ខ្មែរ", uz: "Oʻzbek" };
const MIN_FILL_MS = 3000; // a person cannot read and fill the form faster
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 60; // a whole class may share the school's one address
const SEND_TIMEOUT_MS = 10000;
const hits = new Map(); // per server instance: slows a flood, not a hard limit

function tooMany(address, now) {
  const recent = (hits.get(address) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  if (hits.size > 1000) hits.clear();
  hits.set(address, recent);
  return recent.length > MAX_PER_WINDOW;
}

function sameSite(headers) {
  try {
    return new URL(headers.origin).host === headers.host;
  } catch {
    return false; // missing or malformed Origin
  }
}

function clean(value, limit, keepLines) {
  if (typeof value !== "string") return "";
  const stripped = value.replace(keepLines ? /[^\P{Cc}\n]/gu : /\p{Cc}/gu, " ").trim();
  return stripped.length > limit ? null : stripped;
}

export function parse(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const fields = {
    name: clean(body.name ?? "", LIMITS.name, false),
    klass: clean(body.klass ?? "", LIMITS.klass, false),
    contact: clean(body.contact ?? "", LIMITS.contact, false),
    message: clean(body.message, LIMITS.message, true),
    replyLang: Object.hasOwn(REPLY_LANGS, body.replyLang) ? body.replyLang : "ko",
  };
  if (fields.name === null || fields.klass === null || fields.contact === null || !fields.message) return null;
  return fields;
}

function isBot(body) {
  return Boolean(body.website) || !(Number(body.elapsed) >= MIN_FILL_MS);
}

function mail(fields, env) {
  return {
    from: env.JNMT_FROM || "JNMT <onboarding@resend.dev>",
    to: [env.JNMT_TO_EMAIL],
    // Only a plain address becomes Reply-To, so a student cannot inject a header.
    ...(EMAIL.test(fields.contact) ? { reply_to: fields.contact } : {}),
    subject: "[JNMT] 새 질문" + (fields.klass ? " · " + fields.klass : ""),
    text: [
      "이름: " + (fields.name || "(없음)"),
      "반: " + (fields.klass || "(없음)"),
      "답장 받을 곳: " + (fields.contact || "(없음)"),
      "답장 언어: " + REPLY_LANGS[fields.replyLang],
      "",
      fields.message,
    ].join("\n"),
  };
}

async function deliver(fields, env) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(mail(fields, env)),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error("mail service answered " + response.status);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  if (!sameSite(req.headers)) return res.status(403).json({ ok: false });
  const address = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  if (tooMany(address, Date.now())) return res.status(429).json({ ok: false });

  let body;
  try {
    body = req.body; // Vercel parses JSON lazily and throws on bad input
  } catch {
    return res.status(400).json({ ok: false });
  }
  const fields = parse(body);
  if (!fields) return res.status(400).json({ ok: false });
  if (isBot(body)) return res.status(200).json({ ok: true }); // tell bots nothing

  if (!process.env.RESEND_API_KEY || !process.env.JNMT_TO_EMAIL) {
    console.error("jnmt: mail is not configured");
    return res.status(503).json({ ok: false });
  }
  try {
    await deliver(fields, process.env);
  } catch (error) {
    console.error("jnmt: mail not sent:", error.message);
    return res.status(502).json({ ok: false });
  }
  return res.status(200).json({ ok: true });
}
