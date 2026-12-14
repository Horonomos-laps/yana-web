/* Yana — "pair-drawing" cursors.
   Six labelled cursors fly in, sketch a dashed box around each block as it
   scrolls into view, then type its heading. Plays on every page load,
   only for mouse users without reduced-motion. Add ?cursors to the URL to force it.
   Content is visible without this script; it only hides blocks it is about to draw. */
(function () {
  "use strict";
  const force = new URLSearchParams(location.search).has("cursors");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!("IntersectionObserver" in window) || (!force && (reduced || !mouse))) return;

  const NAMES = { vi: ["Bạn", "Giám Thị"], en: ["You", "Auditor"], ko: ["나", "감사자"], ja: ["あなた", "監査役"], zh: ["你", "审计员"] };
  const who = NAMES[(document.documentElement.lang || "vi").slice(0, 2)] || NAMES.en;
  const CREW = [
    { name: "Yana", fill: "#6440f0", ink: "#ffffff" },
    { name: who[0], fill: "#7ee0a8", ink: "#111111" },
    { name: who[1], fill: "#ffb3d9", ink: "#111111" },
    { name: "Planner", fill: "#ffe27a", ink: "#111111" },
    { name: "Builder", fill: "#c4e9ff", ink: "#111111" },
    { name: "Reviewer", fill: "#ffc8a2", ink: "#111111" },
  ];
  const ENDING = ".sk-final, .sk-site-footer, .sk-legal";
  const ENDING_TARGETS = ".sk-final h2, .sk-final-actions, .sk-foot-brand, .sk-foot-col, .sk-legal h2, .sk-legal li";
  const ARROW = "M1 1 L1 17 L5.5 13 L9 20 L12 18.6 L8.6 12 L14.5 12 Z";
  const CARET = "M6 -8 L8 -8 L8 8 L6 8 Z";
  const TARGETS = [
    "main h1", "main h2", "main h3", "main p", "main li", ".copy h1",
    ".legal-card", ".dl-card", ".info-card", ".ver-card", ".timeline-card", ".wp-step-box",
    ".wp-pipeline-card", ".wp-abstract", ".wp-meta-item", ".wp-table-wrap", "main figure",
    ".glass", ".media-frame", ".wheel-frame", ".cap", ".layer", ".flow-step", ".jn-main form", ENDING_TARGETS,
  ].join(",");
  const MAX_TARGETS = 160;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  const style = document.createElement("style");
  style.textContent =
    ".yc-wait{opacity:0!important;transform:translateY(8px)}" +
    ".yc-built{animation:yc-pop .4s cubic-bezier(.16,1,.3,1)}" +
    "@keyframes yc-pop{from{opacity:.2;transform:translateY(6px) scale(.99)}to{opacity:1;transform:none}}" +
    ".yc-label{position:absolute;left:14px;top:20px;padding:1px 10px;border:2px solid #1d1d1d;border-radius:999px;" +
    "font:400 15px/1.3 'Patrick Hand','Gaegu',cursive,system-ui,sans-serif;white-space:nowrap;box-shadow:2px 3px 0 #1d1d1d}";
  document.head.appendChild(style);

  /* ---- targets: everything below the fold that is not nested in another target */
  const all = Array.from(document.querySelectorAll(TARGETS)).filter((el) => el.getBoundingClientRect().height > 0);
  const below = all.filter((el) => !all.some((o) => o !== el && o.contains(el) && !/^H\d$/.test(el.tagName)))
    .filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.85);
  /* the cap applies to the page body only, so a long page never starves its ending */
  const picked = below.filter((el) => !el.closest(ENDING)).slice(0, MAX_TARGETS)
    .concat(below.filter((el) => el.closest(ENDING)));
  if (!picked.length) return;
  picked.forEach((el) => el.classList.add("yc-wait"));

  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  const sizeLayer = () => { layer.style.height = document.documentElement.scrollHeight + "px"; };
  layer.style.cssText = "position:absolute;left:0;top:0;width:100%;z-index:60;pointer-events:none;overflow:hidden";
  sizeLayer();
  document.body.appendChild(layer);
  addEventListener("resize", sizeLayer);

  function makeCursor(c) {
    const node = document.createElement("div");
    node.style.cssText = "position:absolute;left:0;top:0;will-change:transform;opacity:0;transition:opacity .25s";
    node.innerHTML =
      '<svg width="22" height="26" viewBox="0 0 16 22" style="display:block;overflow:visible">' +
      '<path d="' + ARROW + '" fill="' + c.fill + '" stroke="#1d1d1d" stroke-width="1.6" stroke-linejoin="round"/></svg>' +
      '<span class="yc-label" style="background:' + c.fill + ";color:" + c.ink + '">' + c.name + "</span>";
    layer.appendChild(node);
    return { node, path: node.querySelector("path"), fill: c.fill, x: -120, y: -120, vx: 0, vy: 0, state: "off", job: null, leftAt: 0 };
  }
  const crew = CREW.map(makeCursor);

  /* ---- typing: split text nodes into shown + invisible halves so layout never moves */
  function splitText(el) {
    if (!/^H\d$/.test(el.tagName)) return null;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const parts = [];
    for (let n = walk.nextNode(); n; n = walk.nextNode()) parts.push(n);
    if (!parts.length) return null;
    const items = parts.map((node) => {
      const wrap = document.createElement("span"), shown = document.createElement("span"), rest = document.createElement("span");
      rest.style.visibility = "hidden";
      rest.textContent = node.nodeValue;
      wrap.append(shown, rest);
      node.replaceWith(wrap);
      return { node, wrap, shown, rest, text: node.nodeValue, n: 0 };
    });
    return { items, total: items.reduce((s, i) => s + i.text.length, 0) };
  }
  function typeTo(t, frac) {
    let left = Math.round(t.total * frac), last = null;
    t.items.forEach((it) => {
      const k = clamp(left, 0, it.text.length);
      left -= k;
      if (k !== it.n) { it.n = k; it.shown.textContent = it.text.slice(0, k); it.rest.textContent = it.text.slice(k); }
      if (k > 0) last = it;
    });
    if (!last) return null;
    const r = last.shown.getClientRects();
    const box = r[r.length - 1];
    return box ? { x: box.right + scrollX + 2, y: box.top + scrollY + box.height / 2 } : null;
  }
  const unsplit = (t) => t.items.forEach((it) => it.wrap.isConnected && it.wrap.replaceWith(it.node));

  function reveal(el) {
    el.classList.remove("yc-wait");
    el.classList.add("yc-built");
    setTimeout(() => el.classList.remove("yc-built"), 450);
  }

  /* ---- jobs */
  const queue = [];
  let done = 0, raf = 0, last = 0, finished = false;

  function sketchBox(cur, job) {
    const b = document.createElement("div");
    const radius = getComputedStyle(job.el).borderRadius;
    b.style.cssText = "position:absolute;box-sizing:border-box;width:0;height:0;transition:opacity .3s;" +
      "left:" + job.x + "px;top:" + job.y + "px;border:2px dashed " + cur.fill + ";border-radius:" + radius + ";background:" + cur.fill + "18";
    layer.appendChild(b);
    return b;
  }
  function assign(now) {
    while (queue.length) {
      const free = crew.filter((c) => !c.job);
      if (!free.length) return;
      const el = queue.shift();
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) { reveal(el); done++; continue; }
      const job = { el, x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, phase: "fly", t0: now };
      const dist = (c) => (c.state === "off" ? Infinity : Math.hypot(c.x - job.x, c.y - job.y));
      const cur = free.sort((a, b) => dist(a) - dist(b))[0];
      if (cur.state === "off") place(cur, job.x < innerWidth / 2 ? -60 : innerWidth + 60, job.y - 80);
      cur.state = "on";
      cur.node.style.opacity = "1";
      cur.job = job;
    }
  }
  function place(c, x, y) {
    c.x = x; c.y = y; c.vx = 0; c.vy = 0;
    c.node.style.transform = "translate3d(" + x + "px," + y + "px,0)";
  }

  /* returns [targetX, targetY, stiffness] or null when the cursor was snapped this frame */
  function steer(c, now) {
    const j = c.job;
    if (!j) {
      if (c.state === "on" && !queue.length) { c.state = "leaving"; c.leftAt = now; c.node.style.opacity = "0"; }
      if (c.state === "leaving" && now - c.leftAt > 400) c.state = "off";
      return [c.x < innerWidth / 2 ? -90 : innerWidth + 90, c.y, 120];
    }
    if (j.phase === "fly") {
      if (Math.hypot(c.x - j.x, c.y - j.y) < 14 || now - j.t0 > 480) { j.phase = "draw"; j.t0 = now; j.box = sketchBox(c, j); j.ms = clamp(j.w * 0.4, 200, 420); }
      return [j.x, j.y, 170];
    }
    if (j.phase === "draw") {
      const k = ease(clamp((now - j.t0) / j.ms, 0, 1));
      j.box.style.width = k * j.w + "px";
      j.box.style.height = k * j.h + "px";
      if (k >= 1) finishDraw(j, now);
      return [j.x + k * j.w, j.y + k * j.h, 260];
    }
    return typeStep(c, j, now);
  }
  function finishDraw(j, now) {
    j.phase = "type"; j.t0 = now;
    reveal(j.el);
    j.text = splitText(j.el);
    j.ms = j.text ? clamp(j.text.total * 28, 260, 900) : 260;
    const box = j.box;
    box.style.opacity = "0";
    setTimeout(() => box.remove(), 350);
  }
  function typeStep(c, j, now) {
    const t = now - j.t0, k = clamp(t / j.ms, 0, 1);
    const at = j.text ? typeTo(j.text, k) : null;
    if (t >= j.ms + (j.text ? 160 : 0)) {
      if (j.text) unsplit(j.text);
      c.path.setAttribute("d", ARROW);
      c.job = null;
      done++;
      return [c.x, c.y, 220];
    }
    if (at) { if (c.path.getAttribute("d") !== CARET) c.path.setAttribute("d", CARET); place(c, at.x, at.y); return null; }
    return [j.x + 24 + k * Math.max(0, j.w - 72), j.y + Math.min(j.h / 2, 56), 220];
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    assign(now);
    let busy = queue.length > 0;
    crew.forEach((c) => {
      if (c.state === "off") return;
      busy = true;
      const aim = steer(c, now);
      if (!aim) return;
      const damp = 2 * Math.sqrt(aim[2]) * 0.85;
      c.vx += ((aim[0] - c.x) * aim[2] - c.vx * damp) * dt;
      c.vy += ((aim[1] - c.y) * aim[2] - c.vy * damp) * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.node.style.transform = "translate3d(" + c.x + "px," + c.y + "px,0)";
    });
    if (done >= picked.length && !busy) return finish();
    raf = busy ? requestAnimationFrame(frame) : 0;
  }
  function wake() { if (!raf && !finished) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function finish() {
    finished = true;
    removeEventListener("resize", sizeLayer);
    setTimeout(() => layer.remove(), 400);
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      queue.push(e.target);
      setTimeout(() => { if (e.target.classList.contains("yc-wait")) reveal(e.target); }, 4000);
    });
    wake();
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  picked.forEach((el) => io.observe(el));

  /* safety net: never leave a block hidden if the user jumps around fast */
  addEventListener("scroll", () => {
    picked.forEach((el) => {
      if (!el.classList.contains("yc-wait")) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0) reveal(el);
    });
  }, { passive: true });
})();
