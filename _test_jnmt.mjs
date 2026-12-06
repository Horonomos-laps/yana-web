// horonomos.com/jnmt: the mail function, the page texts and the host redirect.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import handler, { parse } from "./docs/api/jnmt.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
let sent = [];
let mailStatus = 200;
globalThis.fetch = async (url, options) => {
  sent.push({ url, body: JSON.parse(options.body) });
  return { ok: mailStatus === 200, status: mailStatus };
};
console.error = () => {};

async function call(body, { method = "POST", origin = "https://horonomos.com", address = "1.1.1.1" } = {}) {
  const res = { code: 0, setHeader() {}, status(code) { this.code = code; return this; }, json() { return this; } };
  await handler({ method, headers: { origin, host: "horonomos.com", "x-forwarded-for": address }, body }, res);
  return res.code;
}
const good = { message: "질문 있어요", replyLang: "vi", elapsed: 9000 };

// boundaries
for (const bad of [null, "", [], {}, { message: "" }, { message: "   " }, { message: 5 },
  { message: "a".repeat(2001) }, { message: "x", name: "n".repeat(61) }]) assert.equal(parse(bad), null);
assert.equal(parse({ message: "a".repeat(2000) }).message.length, 2000);
assert.equal(parse({ message: "a\x00b\nc" }).message, "a b\nc");
assert.equal(parse({ message: "x", name: "a\r\nBcc: z" }).name, "a  Bcc: z");
assert.equal(parse({ message: "x", replyLang: "__proto__" }).replyLang, "ko");

delete process.env.RESEND_API_KEY;
assert.equal(await call(good), 503, "unconfigured mail must not look sent");
process.env.RESEND_API_KEY = "test-key";
process.env.JNMT_TO_EMAIL = "owner@example.invalid";

assert.equal(await call(good, { method: "GET" }), 405);
assert.equal(await call(good, { origin: "https://evil.example" }), 403);
assert.equal(await call(good, { origin: "" }), 403, "no Origin header");
assert.equal(await call({ ...good, website: "spam" }), 200);
assert.equal(await call({ ...good, elapsed: 10 }), 200);
assert.equal(sent.length, 0, "bots must not reach the mailbox");

assert.equal(await call(good), 200);
assert.deepEqual(sent[0].body.to, ["owner@example.invalid"]);
assert.match(sent[0].body.text, /Tiếng Việt[\s\S]*질문 있어요/);

mailStatus = 500;
assert.equal(await call(good), 502);
mailStatus = 200;
let last = 0;
for (let i = 0; i < 61; i++) last = await call(good, { address: "9.9.9.9" });
assert.equal(last, 429);

// contact field: optional, bounded, and only a plain address becomes Reply-To
assert.equal(parse({ message: "x", contact: "c".repeat(101) }), null);
assert.equal(parse({ message: "x", contact: 5 }).contact, "");
assert.equal(parse({ message: "x", contact: "a@b.kr\r\nBcc: z@z.zz" }).contact, "a@b.kr  Bcc: z@z.zz");
sent = [];
assert.equal(await call({ ...good, contact: "student@example.kr" }), 200);
assert.equal(sent[0].body.reply_to, "student@example.kr");
assert.match(sent[0].body.text, /답장 받을 곳: student@example\.kr/);
sent = [];
assert.equal(await call({ ...good, contact: "kakao: mytalk" }), 200);
assert.equal("reply_to" in sent[0].body, false, "a messenger ID is not an email address");
assert.match(sent[0].body.text, /kakao: mytalk/);
sent = [];
assert.equal(await call({ ...good, contact: "a@b.kr\r\nBcc: z@z.zz" }), 200);
assert.equal("reply_to" in sent[0].body, false, "a header injection attempt is not an address");

// every language has every text, and the page asks only for keys that exist
const window = {};
new Function("window", read("./docs/jnmt/i18n.js"))(window);
const html = read("./docs/jnmt/index.html");
const keys = Object.keys(window.JNMT_TEXT.ko).sort();
const buttons = [...html.matchAll(/data-lang="(\w+)"/g)].map((m) => m[1]);
assert.deepEqual(buttons.sort(), Object.keys(window.JNMT_TEXT).sort());
for (const texts of Object.values(window.JNMT_TEXT)) assert.deepEqual(Object.keys(texts).sort(), keys);
for (const [, key] of html.matchAll(/data-i18n="(\w+)"/g)) assert.ok(keys.includes(key), key);

// the page offers Korean, Vietnamese and English only
assert.deepEqual(Object.keys(window.JNMT_TEXT).sort(), ["en", "ko", "vi"]);
assert.equal(parse({ message: "x", replyLang: "ru" }).replyLang, "ko", "a removed language falls back to Korean");
assert.equal(parse({ message: "x", replyLang: "vi" }).replyLang, "vi");

// the printed address stays on horonomos.com; everything else still moves on
const source = JSON.parse(read("./docs/vercel.json")).redirects[0].source;
const moved = new RegExp("^/" + source.match(/^\/:path\((.*)\)$/)[1] + "$");
for (const path of ["/jnmt", "/jnmt/", "/jnmt/style.css", "/api/jnmt", "/assets/sakura-site.js", "/yana-mark.svg"]) assert.ok(!moved.test(path), path);
for (const path of ["/", "/download.html", "/jnmtx", "/api/other"]) assert.ok(moved.test(path), path);

console.log("jnmt: all checks passed");
