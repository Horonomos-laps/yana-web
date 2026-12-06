(() => {
  "use strict";
  const SEND_TIMEOUT_MS = 15000; // slow school Wi-Fi, but never spin forever
  const loadedAt = Date.now();
  const form = document.getElementById("ask");
  const status = document.getElementById("status");
  const button = document.getElementById("send");
  const langButtons = [...document.querySelectorAll("[data-lang]")];
  let lang = "ko";
  let statusKey = "";

  const text = (key) => window.JNMT_TEXT[lang][key];

  function show(key, kind) {
    statusKey = key;
    status.textContent = key ? text(key) : "";
    status.className = kind || "";
  }

  function setLanguage(next) {
    lang = next;
    document.documentElement.lang = next;
    for (const node of document.querySelectorAll("[data-i18n]")) node.textContent = text(node.dataset.i18n);
    for (const b of langButtons) b.setAttribute("aria-pressed", String(b.dataset.lang === next));
    form.elements.replyLang.value = next;
    show(statusKey, status.className);
  }

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (!data.message.trim()) {
      show("empty", "bad");
      form.elements.message.focus();
      return;
    }
    button.disabled = true;
    show("sending", "");
    try {
      const response = await fetch("/api/jnmt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, elapsed: Date.now() - loadedAt }),
        signal: AbortSignal.timeout ? AbortSignal.timeout(SEND_TIMEOUT_MS) : undefined,
      });
      if (!response.ok) throw new Error("send failed: " + response.status);
      form.reset();
      form.elements.replyLang.value = lang;
      show("sent", "good");
    } catch (error) {
      console.warn("jnmt form:", error);
      show("failed", "bad"); // the typed question stays in the box
    } finally {
      button.disabled = false;
    }
  }

  for (const b of langButtons) b.addEventListener("click", () => setLanguage(b.dataset.lang));
  form.addEventListener("submit", submit);
})();
