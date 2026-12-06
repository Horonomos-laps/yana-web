/* Release log: reads the public GitHub releases of the three projects and shows the newest first.
   The hand-written cards in #static-releases stay as the fallback when GitHub cannot be reached. */
(function () {
  "use strict";
  var LANG = (document.documentElement.lang || "vi").slice(0, 2);
  var REPOS = [
    { repo: "Horonomos-laps/Yana-AI", name: "Yana AI", color: "#059669", bg: "#ecfdf5", icon: "📦" },
    { repo: "Horonomos-laps/Yana-studio", name: "Yana Studio", color: "#2563eb", bg: "#eff6ff", icon: "🍎" },
    { repo: "Horonomos-laps/yana-wheelbot", name: "Wheelbot", color: "#d97706", bg: "#fef3c7", icon: "🤖" }
  ];
  var PER_REPO = 6;
  var CACHE_KEY = "yana-releases-v1";
  var CACHE_MS = 10 * 60 * 1000;
  var T = {
    vi: { on: "Đang hiển thị trực tiếp từ GitHub Releases", none: "Bản này chưa có ghi chú.", open: "Xem trên GitHub", sec: "Tiếng Việt" },
    en: { on: "Shown live from GitHub Releases", none: "No notes for this release.", open: "View on GitHub", sec: "English" },
    ko: { on: "GitHub Releases에서 실시간으로 표시", none: "이 릴리스에는 설명이 없습니다.", open: "GitHub에서 보기", sec: "한국어" }
  }[LANG] || null;
  if (!T) { return; }

  function clean(s) {
    return s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").replace(/^#+\s*/, "").trim();
  }

  function summarize(body) {
    var text = (body || "").replace(/\r/g, "");
    var m = text.match(new RegExp("###\\s*" + T.sec + "\\s*\\n([\\s\\S]*?)(?=\\n###|\\n---|$)"));
    if (m) {
      var paras = m[1].split(/\n\s*\n/).map(clean).filter(Boolean);
      return paras.length > 1 ? [paras[1]] : paras.slice(0, 1);
    }
    var lines = text.split("\n").map(function (l) { return l.trim(); });
    var bullets = lines.filter(function (l) { return /^[-*]\s+/.test(l); })
      .map(function (l) { return clean(l.replace(/^[-*]\s+/, "")); }).filter(Boolean);
    if (bullets.length) { return bullets.slice(0, 4); }
    return lines.map(clean).filter(function (l) { return l && l.length > 3; }).slice(0, 2);
  }

  function fmtDate(iso) {
    var d = new Date(iso);
    var loc = { vi: "vi-VN", en: "en-US", ko: "ko-KR" }[LANG];
    return d.toLocaleDateString(loc, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text) { e.textContent = text; }
    return e;
  }

  function card(r) {
    var item = el("div", "timeline-item");
    var dot = el("div", "timeline-dot");
    dot.style.background = r.meta.color;
    var box = el("div", "timeline-card has-glow-2026");
    var head = el("div", "timeline-header");
    var tag = el("span", "version-tag", r.meta.icon + " " + r.meta.name + " " + r.tag.replace(/^(app-|rt-)?v?/, ""));
    tag.style.color = r.meta.color;
    tag.style.background = r.meta.bg;
    head.appendChild(tag);
    head.appendChild(el("span", "date-tag", fmtDate(r.date)));
    box.appendChild(head);
    box.appendChild(el("h2", "timeline-title", r.title));
    var body = el("div", "timeline-body");
    var ul = el("ul");
    var notes = summarize(r.body);
    if (!notes.length) { notes = [T.none]; }
    notes.forEach(function (n) { ul.appendChild(el("li", "", n.length > 400 ? n.slice(0, 397) + "..." : n)); });
    body.appendChild(ul);
    var a = el("a", "", T.open + " ↗");
    a.href = r.url;
    a.rel = "noopener";
    body.appendChild(a);
    box.appendChild(body);
    item.appendChild(dot);
    item.appendChild(box);
    return item;
  }

  function load() {
    try {
      var c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      if (c && Date.now() - c.at < CACHE_MS) { return Promise.resolve(c.rows); }
    } catch (e) { /* no cache */ }
    return Promise.all(REPOS.map(function (meta) {
      return fetch("https://api.github.com/repos/" + meta.repo + "/releases?per_page=" + PER_REPO,
        { headers: { Accept: "application/vnd.github+json" } })
        .then(function (res) { if (!res.ok) { throw new Error(String(res.status)); } return res.json(); })
        .then(function (list) {
          return list.filter(function (x) { return !x.draft; }).map(function (x) {
            return { meta: meta, tag: x.tag_name, title: x.name || x.tag_name, body: x.body || "",
              date: x.published_at || x.created_at, url: x.html_url };
          });
        });
    })).then(function (all) {
      var rows = [].concat.apply([], all).sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), rows: rows })); } catch (e) { /* full */ }
      return rows;
    });
  }

  var statics = document.getElementById("static-releases");
  var live = document.getElementById("live-releases");
  if (!statics || !live) { return; }
  load().then(function (rows) {
    if (!rows.length) { return; }
    rows.forEach(function (r) { live.appendChild(card(r)); });
    statics.hidden = true;
    var note = document.getElementById("live-note");
    if (note) { note.textContent = T.on; note.hidden = false; }
  }).catch(function () { /* keep the static cards */ });
})();
