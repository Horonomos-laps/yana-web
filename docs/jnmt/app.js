(() => {
  "use strict";
  const SEND_TIMEOUT_MS = 15000; // slow school Wi-Fi, but never spin forever
  const TEXT = {
    sending: "보내는 중...",
    sent: "보냈어요. 고마워요!",
    empty: "질문을 써 주세요.",
    failed: "보내지 못했어요. 잠시 후에 다시 눌러 주세요.",
  };
  const loadedAt = Date.now();
  const form = document.getElementById("ask");
  const status = document.getElementById("status");
  const button = document.getElementById("send");

  function show(key, kind) {
    status.textContent = key ? TEXT[key] : "";
    status.className = kind || "";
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
      show("sent", "good");
    } catch (error) {
      console.warn("jnmt form:", error);
      show("failed", "bad"); // the typed question stays in the box
    } finally {
      button.disabled = false;
    }
  }

  form.addEventListener("submit", submit);
})();
