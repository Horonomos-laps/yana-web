/* One simulated decision shared by the CSV demo and the two product previews. */
(function () {
  'use strict';

  const translations = {
    vi: {
      waiting: 'Chờ bạn duyệt', approved: 'Đã duyệt', pending: 'Đang chờ', blocked: 'Đã chặn',
      approve: 'Duyệt bản sửa', later: 'Để sau', block: 'Chặn', items: 'sản phẩm đã nhập',
      failure: 'Lần nhập dừng ở dòng 4 vì dòng đó trống.',
      success: 'Đã bỏ qua dòng trống. Cả 3 sản phẩm đã vào danh sách.',
      rejected: 'Bản sửa bị chặn. Lần nhập vẫn dừng ở dòng 4.',
    },
    en: {
      waiting: 'Waiting for approval', approved: 'Approved', pending: 'Pending', blocked: 'Blocked',
      approve: 'Approve fix', later: 'Later', block: 'Block', items: 'products imported',
      failure: 'The import stopped at line 4 because it is blank.',
      success: 'The blank line was skipped. All 3 products were imported.',
      rejected: 'The fix was blocked. The import still stops at line 4.',
    },
    ja: {
      waiting: '承認待ち', approved: '承認済み', pending: '保留中', blocked: 'ブロック済み',
      approve: '修正を承認', later: '後で', block: 'ブロック', items: '件の商品をインポート',
      failure: '4 行目が空行のため、インポートが止まりました。',
      success: '空行をスキップしました。3 件の商品をすべてインポートしました。',
      rejected: '修正はブロックされました。インポートは 4 行目で止まったままです。',
    },
    ko: {
      waiting: '승인 대기', approved: '승인됨', pending: '보류 중', blocked: '차단됨',
      approve: '수정 승인', later: '나중에', block: '차단', items: '개 상품 가져옴',
      failure: '4번째 줄이 비어 있어 가져오기가 멈췄습니다.',
      success: '빈 줄을 건너뛰었습니다. 상품 3개를 모두 가져왔습니다.',
      rejected: '수정이 차단되었습니다. 가져오기는 여전히 4번째 줄에서 멈춥니다.',
    },
    zh: {
      waiting: '等待批准', approved: '已批准', pending: '待定', blocked: '已拦截',
      approve: '批准修复', later: '稍后', block: '拦截', items: '个商品已导入',
      failure: '第 4 行是空行，导入在此中断。',
      success: '已跳过空行，3 个商品全部导入。',
      rejected: '修复已被拦截，导入仍在第 4 行中断。',
    },
  };
  const lang = (document.documentElement.lang || 'vi').toLowerCase().split('-')[0];
  const copy = translations[lang] || translations.vi;
  const states = {
    open: { status: copy.waiting, tag: 'wait', decision: '—', message: copy.failure },
    allow: { status: copy.approved, tag: 'ok', decision: copy.approve, message: copy.success },
    later: { status: copy.pending, tag: 'wait', decision: copy.later, message: copy.failure },
    block: { status: copy.blocked, tag: 'deny', decision: copy.block, message: copy.rejected },
  };
  const alternatives = {
    before: "const rows = csv.split('\\n').slice(1);",
    after: "const rows = csv.split('\\n').slice(1).filter((row) => row.trim());",
  };

  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const updateText = (selector, value) => all(selector).forEach((element) => {
    element.textContent = value;
  });
  const sample = all('[data-csv-line] code').slice(1).map((line) => line.textContent);
  const actions = all('[data-choose]');
  const resets = all('[data-reset]');
  const table = document.querySelector('[data-csv-table]');
  const tableBody = table.querySelector('tbody');

  function importSample(approved) {
    const lines = approved ? sample.filter((row) => row.trim()) : sample;
    if (lines.some((row) => !row.trim())) return [];
    return lines.map((row) => row.split(','));
  }

  function renderTable(rows) {
    const entries = rows.map((row) => {
      const entry = document.createElement('tr');
      row.forEach((value) => {
        const cell = entry.insertCell();
        cell.textContent = value;
      });
      return entry;
    });
    tableBody.replaceChildren(...entries);
    table.hidden = rows.length === 0;
    document.querySelector('[data-csv-empty]').hidden = rows.length > 0;
  }

  function render(key) {
    const state = states[key];
    const approved = key === 'allow';
    const settled = approved || key === 'block';
    const rows = importSample(approved);
    renderTable(rows);
    all('[data-status]').forEach((badge) => {
      badge.classList.remove('wait', 'ok', 'deny');
      badge.classList.add(state.tag);
      badge.textContent = state.status;
    });
    updateText('[data-message]', state.message);
    updateText('[data-decision]', state.decision);
    updateText('[data-output]', lang === 'ko' ? `${rows.length}${copy.items}` : `${rows.length} ${copy.items}`);
    updateText('[data-csv-count]', rows.length);
    updateText('[data-code]', approved ? alternatives.after : alternatives.before);
    actions.forEach((button) => { button.disabled = settled; });
    resets.forEach((button) => { button.hidden = key === 'open'; });
    document.querySelector('[data-csv-actions]').hidden = settled;
    document.body.dataset.sample = key;
  }

  function choose(event) {
    const button = event.currentTarget;
    const key = button.dataset.choose || 'open';
    render(key);
    updateText('[data-announcement]', states[key].message);
    const panel = button.closest('[data-decision-panel]');
    if (key === 'open') panel.querySelector('[data-choose="allow"]').focus();
    if (button.disabled) panel.querySelector('[data-reset]').focus();
  }

  function switcher(control, view) {
    const buttons = all(`[data-${control}]`);
    const panels = all(`[data-${view}]`);
    function pick(value) {
      buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset[control] === value)));
      panels.forEach((panel) => { panel.hidden = panel.dataset[view] !== value; });
    }
    buttons.forEach((button) => button.addEventListener('click', () => pick(button.dataset[control])));
    if (buttons.length) pick(buttons[0].dataset[control]);
  }

  [...actions, ...resets].forEach((button) => button.addEventListener('click', choose));
  switcher('show', 'panel');
  switcher('step', 'view');
  render('open');
})();
