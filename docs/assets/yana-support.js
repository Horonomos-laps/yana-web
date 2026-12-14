/* Support page: colour each channel, filter by group, copy an address or number. */
(function () {
  const grid = document.querySelector(".contact-bento");
  if (!grid) return;
  const lang = (document.documentElement.lang || "vi").slice(0, 2);
  const L = {
    vi: { all: "Tất cả", help: "Hỗ trợ kỹ thuật", social: "Mạng xã hội", copy: "Sao chép", done: "Đã sao chép", filter: "Lọc kênh liên hệ" },
    en: { all: "All", help: "Support", social: "Social", copy: "Copy", done: "Copied", filter: "Filter contact channels" },
    ja: { all: "すべて", help: "サポート", social: "SNS", copy: "コピー", done: "コピーしました", filter: "連絡先を絞り込む" },
    ko: { all: "전체", help: "기술 지원", social: "소셜", copy: "복사", done: "복사됨", filter: "연락 채널 필터" },
    zh: { all: "全部", help: "技术支持", social: "社交", copy: "复制", done: "已复制", filter: "筛选联系渠道" }
  };
  const t = L[lang] || L.vi;
  const helpLink = /^(mailto:|tel:|https:\/\/github\.com)/;

  const items = Array.from(grid.querySelectorAll(".contact-card")).map((card) => {
    const href = card.getAttribute("href");
    const item = document.createElement("div");
    item.className = "yc-item";
    item.dataset.group = helpLink.test(href) ? "help" : "social";
    card.before(item);
    item.appendChild(card);
    const value = /^(mailto:|tel:)/.test(href) ? href.replace(/^\w+:/, "") : card.dataset.channel === "zalo" ? href.split("/").pop() : "";
    if (value && navigator.clipboard) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "yc-copy";
      button.textContent = t.copy;
      button.setAttribute("aria-live", "polite");
      button.addEventListener("click", () => {
        navigator.clipboard.writeText(value).then(() => {
          button.textContent = t.done;
          setTimeout(() => { button.textContent = t.copy; }, 1600);
        }, () => {});
      });
      item.appendChild(button);
    }
    return item;
  });

  const bar = document.createElement("div");
  bar.className = "yc-filter";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", t.filter);
  const chips = ["all", "help", "social"].map((name) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.textContent = t[name];
    chip.setAttribute("aria-pressed", String(name === "all"));
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      items.forEach((item) => { item.hidden = name !== "all" && item.dataset.group !== name; });
    });
    bar.appendChild(chip);
    return chip;
  });
  grid.before(bar);
})();
