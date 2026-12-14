/* Yana — programming icons circling the closing CTA on three flattened rings.
   Replaces the floating tiles in .sk-field. Icons stay upright and faint.
   With reduced motion the icons sit on their rings and do not move. */
(function () {
  "use strict";
  const base = new URL(".", document.currentScript.src);
  const fields = document.querySelectorAll(".sk-final .sk-field");
  if (!fields.length) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* "app:x" is an app icon (already has its own shape); anything else is a logo placed on a white tile */
  const source = (name) => {
    if (name === "app:yana") return "yana-rabbit-app-icon.png";
    if (name.startsWith("app:")) return "mac-icons/icon-mac-" + name.slice(4) + ".png";
    return "dev-icons/" + name + ".svg";
  };

  /* one flattened ellipse per ring: radius in px before scaling, period in seconds */
  const ORBITS = [
    { radius: 480, period: 82, size: 48, apps: ["app:yana", "app:terminal", "app:claude", "app:chatgpt",
      "app:gemini", "app:ghostty", "app:warp", "app:docker", "app:github-copilot", "app:xcode"] },
    { radius: 620, period: 110, size: 56, apps: ["git", "github", "python", "javascript", "typescript", "react",
      "nodedotjs", "rust", "go", "cplusplus", "swift", "kotlin", "app:antigravity", "app:manus"] },
    { radius: 790, period: 120, size: 64, apps: ["kubernetes", "linux", "postgresql", "redis", "mongodb", "vite",
      "npm", "neovim", "jetbrains", "postman", "vuedotjs", "svelte", "nextdotjs", "tailwindcss", "html5", "php"] },
  ];
  const SQUASH = 0.6;
  /* room kept between an icon and the section edge, for its drop shadow */
  const EDGE = 28;
  const MAX_RADIUS = Math.max(...ORBITS.map((o) => o.radius));
  const MAX_SIZE = Math.max(...ORBITS.map((o) => o.size));
  /* one faint level for every icon, so the text stays on top */
  const ICON_ALPHA = 0.4;
  const LOGO_PAD = 0.18;
  const scaleFor = (width) => (width < 700 ? 0.42 : width < 1000 ? 0.66 : width < 1500 ? 0.86 : 1);

  const LABELS = {
    vi: ["Tạm dừng chuyển động", "Chạy tiếp chuyển động"], en: ["Pause motion", "Resume motion"],
    ko: ["움직임 일시 정지", "움직임 다시 재생"], ja: ["動きを一時停止", "動きを再開"], zh: ["暂停动画", "继续动画"],
  };
  const [pauseText, playText] = LABELS[(document.documentElement.lang || "vi").slice(0, 2)] || LABELS.en;

  const style = document.createElement("style");
  style.textContent =
    ".sk-logo{box-sizing:border-box;background:#fff;border-radius:24%}" +
    ".sk-planet{position:absolute;left:0;top:0;display:block;will-change:transform,opacity}";
  document.head.appendChild(style);

  fields.forEach((field) => {
    field.textContent = "";
    const planets = [];
    ORBITS.forEach((orbit, ring) => {
      orbit.apps.forEach((app, i) => {
        const logo = !app.startsWith("app:");
        const img = document.createElement("img");
        img.className = "sk-planet" + (logo ? " sk-logo" : "");
        img.src = new URL(source(app), base).href;
        img.alt = "";
        img.loading = "lazy";
        img.decoding = "async";
        img.style.filter = "drop-shadow(0 8px 14px rgba(20,30,45,.14))";
        img.style.opacity = String(ICON_ALPHA);
        field.appendChild(img);
        planets.push({ img, orbit, logo, size: 0, start: (i / orbit.apps.length + ring * 0.07) * Math.PI * 2 });
      });
    });

    function place(seconds) {
      const w = field.clientWidth, h = field.clientHeight, scale = scaleFor(w);
      /* shrink the ellipses so no icon ever reaches an edge and gets cut off */
      const reach = (length) => Math.max(0, length / 2 - (MAX_SIZE * scale) / 2 - EDGE);
      const stretch = Math.min(1, reach(w) / (MAX_RADIUS * scale));
      const squash = Math.min(SQUASH, reach(h) / (MAX_RADIUS * scale));
      planets.forEach((p) => {
        const size = Math.round(p.orbit.size * scale);
        if (p.size !== size) {
          p.size = size;
          p.img.style.width = p.img.style.height = size + "px";
          /* px, not %: percentage padding is measured against the whole section */
          if (p.logo) p.img.style.padding = Math.round(size * LOGO_PAD) + "px";
        }
        const a = p.start + (seconds / p.orbit.period) * Math.PI * 2;
        const dx = Math.cos(a) * p.orbit.radius * scale * stretch;
        const dy = Math.sin(a) * p.orbit.radius * scale * squash;
        p.img.style.transform = "translate3d(" + (w / 2 + dx - size / 2) + "px," + (h / 2 + dy - size / 2) + "px,0)";
      });
    }
    place(0);
    if (reduced) { addEventListener("resize", () => place(0)); return; }

    let raf = 0, visible = false, paused = false, elapsed = 0, previous = 0;
    const frame = (now) => {
      elapsed += previous ? (now - previous) / 1000 : 0;
      previous = now;
      place(elapsed);
      raf = requestAnimationFrame(frame);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      previous = 0;
      raf = visible && !paused ? requestAnimationFrame(frame) : 0;
    };
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(field);

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "sk-motion-toggle";
    toggle.textContent = pauseText;
    toggle.addEventListener("click", () => {
      paused = !paused;
      toggle.textContent = paused ? playText : pauseText;
      sync();
    });
    field.parentElement.appendChild(toggle);
  });
})();
