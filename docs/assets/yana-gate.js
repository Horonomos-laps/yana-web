/* Self-playing scene: three actions meet the yana-rt wall. Nothing to click. */
(function () {
  const root = document.querySelector("[data-gate]");
  if (!root) return;
  const chip = root.querySelector(".yg-chip");
  const steps = Array.from(root.querySelectorAll(".yg-steps li"));
  const done = Array.from(root.querySelectorAll(".yg-pc li"));
  const result = root.querySelector(".yg-pc p");
  const STATES = ["at-start", "at-gate", "passed", "approving", "pressed", "allowed", "asking", "blocked"];
  /* reduced motion: keep the finished picture that the plain HTML already shows */
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let timers = [], current = 0, visible = false, paused = false;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const state = (...names) => { root.classList.remove(...STATES); root.classList.add(...names); };
  const finish = (i) => { done[i].classList.add("is-done"); if (i === 1) result.classList.add("is-done"); };

  function play(i) {
    stop();
    current = i;
    if (i === 0) { done.forEach((li) => li.classList.remove("is-done")); result.classList.remove("is-done"); }
    steps.forEach((li, n) => li.classList.toggle("is-on", n === i));
    const kind = steps[i].dataset.kind;
    root.dataset.kind = kind;
    chip.querySelector("small").textContent = steps[i].querySelector("small").textContent;
    chip.querySelector("code").textContent = steps[i].querySelector("code").textContent;
    state("at-start");
    later(250, () => state("at-gate"));
    let end;
    if (kind === "pass") {
      later(1350, () => state("at-gate", "allowed"));
      later(2100, () => state("passed"));
      later(2900, () => finish(i));
      end = 3600;
    } else if (kind === "ask") {
      later(1350, () => state("at-gate", "asking"));
      later(2600, () => state("at-gate", "asking", "approving"));
      later(3700, () => state("at-gate", "asking", "approving", "pressed"));
      later(4300, () => state("passed"));
      later(5100, () => finish(i));
      end = 5900;
    } else {
      later(1350, () => state("blocked"));
      later(2500, () => finish(i));
      end = 5600;
    }
    later(end, () => play((i + 1) % steps.length));
  }

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "yg-toggle";
  toggle.textContent = root.dataset.pause;
  toggle.addEventListener("click", () => {
    paused = !paused;
    toggle.textContent = paused ? root.dataset.play : root.dataset.pause;
    if (paused) stop(); else play(current);
  });
  root.appendChild(toggle);
  root.classList.add("is-live");

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (!visible) stop();
    else if (!paused) play(current);
  }, { threshold: 0.35 }).observe(root);
})();
