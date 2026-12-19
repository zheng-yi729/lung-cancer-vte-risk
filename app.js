/* ICU 肺癌 VTE 风险评估 · 交互逻辑 */
(function () {
  'use strict';

  var MAX = 101;
  var LOW_CUT = 46;
  var HIGH_CUT = 66.5;
  var STORE_KEY = 'lung_cancer_vte_scale_v1';

  var ITEMS = [
    {
      id: 'ptt', group: 'lab', name: 'PTT', abbr: '部分凝血活酶时间', unit: 's',
      rule: '＜34.47 计 0 分；≥34.47 计 39 分', pts: 39,
      brief: '反映内源性凝血功能，数值越高，血液凝固越慢',
      meaning: '凝血功能检查中的一项，反映内源性凝血途径是否正常。数值高于参考范围，说明血液凝固过程变慢，可能与凝血因子消耗、肝功能异常或使用抗凝药物等有关；在 ICU 危重患者中，它也常作为病情严重程度的参考信号。',
      howto: '抄写化验单上 PTT 的原始数值，单位是秒（s），例如 41.20。',
      scoreText: '≥ 34.47 s 计 39 分；＜ 34.47 s 计 0 分',
      test: function (v) { return v >= 34.47; }
    },
    {
      id: 'cr', group: 'lab', name: '肌酐', abbr: 'Creatinine', unit: 'mg/dL',
      rule: '≥0.79 计 0 分；＜0.79 计 13 分', pts: 13,
      brief: '反映肾功能，数值偏低常见于肌肉量少、营养状态差',
      meaning: '肌酐是评估肾功能的常用指标。ICU 患者肌酐偏低，常与肌肉量少、营养不良或长期卧床有关；这类患者往往体质较弱、活动量少，血栓风险相对更高。',
      howto: '抄写最近一次血生化中的肌酐数值，单位是 mg/dL，例如 0.62。注意不要填成 μmol/L 的数值。',
      scoreText: '＜ 0.79 mg/dL 计 13 分；≥ 0.79 mg/dL 计 0 分',
      test: function (v) { return v < 0.79; }
    },
    {
      id: 'plt', group: 'lab', name: '血小板计数', abbr: 'PLT', unit: '×10⁹/L',
      rule: '＞135.50 计 0 分；≤135.50 计 11 分', pts: 11,
      brief: '反映血小板数量，偏低提示止血与凝血状态异常',
      meaning: '血小板既参与止血，也参与血栓形成。ICU 患者血小板计数下降，常见于感染消耗、药物影响或骨髓抑制，往往提示病情更复杂，需要关注凝血状态。',
      howto: '抄写血常规中的血小板计数，单位是 ×10⁹/L，例如 128。',
      scoreText: '≤ 135.50 ×10⁹/L 计 11 分；＞ 135.50 ×10⁹/L 计 0 分',
      test: function (v) { return v <= 135.50; }
    },
    {
      id: 'wbc', group: 'lab', name: '白细胞计数', abbr: 'WBC', unit: '×10⁹/L',
      rule: '＞2.05 计 0 分；≤2.05 计 11 分', pts: 11,
      brief: '反映感染与炎症状态，明显偏低常提示病情较重',
      meaning: '白细胞是身体抵抗感染的主力。数值明显偏低，常见于严重感染消耗、化疗后骨髓抑制等情况；而感染与炎症会激活凝血系统，与血栓形成密切相关。',
      howto: '抄写血常规中的白细胞计数，单位是 ×10⁹/L，例如 1.90。',
      scoreText: '≤ 2.05 ×10⁹/L 计 11 分；＞ 2.05 ×10⁹/L 计 0 分',
      test: function (v) { return v <= 2.05; }
    },
    {
      id: 'rf', group: 'cli', name: '呼吸衰竭', abbr: 'RF',
      brief: '肺部换气功能严重受损，常需要氧疗或呼吸支持',
      meaning: '呼吸衰竭指肺部无法维持正常的气体交换，患者常需要吸氧、无创或有创呼吸机支持。这类患者病情重、活动受限、卧床时间长，血栓风险随之升高。',
      howto: '患者当前存在呼吸衰竭（包括需要氧疗或机械通气的情况）选「有」，否则选「无」。',
      scoreText: '有 计 9 分；无 计 0 分',
      options: [{ label: '无', pts: 0 }, { label: '有', pts: 9 }]
    },
    {
      id: 'af', group: 'cli', name: '心房颤动 / 心房扑动', abbr: 'AF/AFL',
      brief: '心房快速不规则跳动，心房内血流容易淤滞',
      meaning: '心房颤动或心房扑动时，心房失去规律有效的收缩，血液容易在心房内淤滞。它本身既增加血栓风险，也常需要抗凝或抗血小板管理。',
      howto: '病历或心电监护提示房颤/房扑选「有」，否则选「无」。',
      scoreText: '有 计 9 分；无 计 0 分',
      options: [{ label: '无', pts: 0 }, { label: '有', pts: 9 }]
    },
    {
      id: 'vaso', group: 'cli', name: '血管活性药物', abbr: 'Vasoactive',
      brief: '使用升压药维持血压，提示循环不稳定',
      meaning: '血管活性药物（如去甲肾上腺素、多巴胺等）用于维持血压和器官灌注。需要这类药物，说明患者循环不稳定、病情危重，通常需要卧床监护，血栓风险较高。',
      howto: '当前正在使用血管活性药物选「使用」，否则选「未使用」。',
      scoreText: '使用 计 4 分；未使用 计 0 分',
      options: [{ label: '未使用', pts: 0 }, { label: '使用', pts: 4 }]
    },
    {
      id: 'anti', group: 'cli', name: '抗血小板药物', abbr: 'Antiplatelet',
      brief: '用于抗血栓的药物，未使用则缺少这层保护',
      meaning: '抗血小板药物（如阿司匹林、氯吡格雷等）能抑制血小板聚集、减少血栓形成，常用于心脑血管疾病患者。按量表规则，未使用者计分。',
      howto: '正在规律使用抗血小板药物选「使用」，否则选「未使用」。',
      scoreText: '未使用 计 4 分；使用 计 0 分',
      options: [{ label: '使用', pts: 0 }, { label: '未使用', pts: 4 }]
    },
    {
      id: 'hf', group: 'cli', name: '心力衰竭', abbr: 'HF',
      brief: '心脏泵血功能下降，导致血流缓慢',
      meaning: '心力衰竭时心脏泵血能力下降，静脉回流受阻、血流缓慢，是静脉血栓的经典危险因素。本量表对心衰采用反向计分：无心力衰竭计 1 分。',
      howto: '存在心力衰竭选「有」，否则选「无」。',
      scoreText: '无 计 1 分；有 计 0 分',
      options: [{ label: '有', pts: 0 }, { label: '无', pts: 1 }]
    }
  ];

  var EXAMPLES = {
    low: { ptt: '30.00', cr: '1.05', plt: '220', wbc: '7.8', rf: 0, af: 0, vaso: 0, anti: 1, hf: 1 },
    mid: { ptt: '41.20', cr: '1.02', plt: '210', wbc: '8.4', rf: 0, af: 1, vaso: 1, anti: 0, hf: 0 },
    high: { ptt: '46.00', cr: '0.62', plt: '128', wbc: '1.90', rf: 1, af: 0, vaso: 1, anti: 0, hf: 0 }
  };

  var ADVICE = {
    pending: ['完成全部 9 项指标录入后显示分层与建议。'],
    low: [
      '按常规基础预防措施处理，定期观察。',
      '结合临床情况复核指标，病情变化时动态复评。'
    ],
    mid: [
      '建议加强预防并密切监测病情变化。',
      '优先复核 PTT、肌酐等高权重指标，结合出血风险评估决定干预强度。'
    ],
    high: [
      '建议积极采取规范预防措施，予以重点监护。',
      '尽快由主管医师结合出血风险与病情制定个体化方案。'
    ]
  };

  var RISK_TEXT = {
    pending: { title: '评分未完成', desc: '填写左侧全部 9 项指标后显示准确结果。', icon: '···' },
    low: { title: '低危 · VTE 低风险', desc: '按常规基础预防措施处理，定期观察。', icon: '✓' },
    mid: { title: '中危 · VTE 中风险', desc: '建议加强预防并密切监测病情变化。', icon: '!' },
    high: { title: '高危 · VTE 高风险', desc: '建议积极采取规范预防措施，予以重点监护。', icon: '!!' }
  };

  var state = { lab: {}, cli: {} };
  var toastTimer = null;

  function $(id) { return document.getElementById(id); }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function blankState() {
    var s = { lab: {}, cli: {} };
    ITEMS.forEach(function (it) {
      if (it.group === 'lab') { s.lab[it.id] = ''; }
      else { s.cli[it.id] = null; }
    });
    return s;
  }

  function renderItems() {
    var labBox = $('labItems');
    var cliBox = $('cliItems');

    ITEMS.filter(function (it) { return it.group === 'lab'; }).forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'item';
      row.id = 'item-' + it.id;
      row.innerHTML =
        '<div class="item-top">' +
          '<div>' +
            '<div class="item-name">' + esc(it.name) + '<span class="item-abbr">' + esc(it.abbr) + '</span></div>' +
            '<div class="item-brief">' + esc(it.brief) + '</div>' +
            '<div class="item-rule">' + esc(it.rule) + '</div>' +
          '</div>' +
          '<div class="score-chip" id="chip-' + it.id + '">待填</div>' +
        '</div>' +
        '<div class="input-wrap">' +
          '<input type="number" id="input-' + it.id + '" min="0" step="any" inputmode="decimal" placeholder="请输入数值" aria-label="' + esc(it.name) + '，单位 ' + esc(it.unit) + '">' +
          '<span class="unit-abs">' + esc(it.unit) + '</span>' +
        '</div>';
      labBox.appendChild(row);
      $('input-' + it.id).addEventListener('input', function (e) {
        state.lab[it.id] = e.target.value;
        update();
      });
    });

    ITEMS.filter(function (it) { return it.group === 'cli'; }).forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'item';
      row.id = 'item-' + it.id;
      var buttons = it.options.map(function (opt, idx) {
        return '<button type="button" class="choice" data-id="' + it.id + '" data-index="' + idx + '" aria-pressed="false">' + esc(opt.label) + '</button>';
      }).join('');
      row.innerHTML =
        '<div class="item-top">' +
          '<div>' +
            '<div class="item-name">' + esc(it.name) + '<span class="item-abbr">' + esc(it.abbr) + '</span></div>' +
            '<div class="item-brief">' + esc(it.brief) + '</div>' +
            '<div class="item-rule">' + esc(it.scoreText) + '</div>' +
          '</div>' +
          '<div class="score-chip" id="chip-' + it.id + '">待选</div>' +
        '</div>' +
        '<div class="choice-wrap">' + buttons + '</div>';
      cliBox.appendChild(row);
    });

    document.querySelectorAll('.choice').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-id');
        var idx = Number(btn.getAttribute('data-index'));
        state.cli[id] = idx;
        document.querySelectorAll('.choice[data-id="' + id + '"]').forEach(function (b, i) {
          var on = i === idx;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', String(on));
        });
        update();
      });
    });
  }

  function renderGuide() {
    var labBox = $('labGuide');
    var cliBox = $('cliGuide');
    if (!labBox || !cliBox) { return; }
    ITEMS.forEach(function (it) {
      var isLab = it.group === 'lab';
      var maxPts = isLab ? it.pts : Math.max.apply(null, it.options.map(function (o) { return o.pts; }));
      var card = document.createElement('article');
      card.className = 'panel guide-card';
      card.innerHTML =
        '<div class="guide-head">' +
          '<div class="guide-name">' + esc(it.name) + '<small>' + esc(it.abbr) + '</small></div>' +
          '<span class="guide-type' + (isLab ? '' : ' cli') + '">' + (isLab ? '化验指标' : '临床特征') + ' · 最高 ' + maxPts + ' 分</span>' +
        '</div>' +
        '<div class="g-label">代表什么</div>' +
        '<p>' + esc(it.meaning) + '</p>' +
        '<div class="g-label">怎么填</div>' +
        '<p>' + esc(it.howto) + '</p>' +
        '<div class="guide-score"><span>计分规则</span><b>' + esc(it.scoreText) + '</b></div>';
      (isLab ? labBox : cliBox).appendChild(card);
    });
  }

  function renderWeights() {
    var list = $('weightList');
    if (!list) { return; }
    var sorted = ITEMS.slice().sort(function (a, b) {
      return (b.pts || 0) - (a.pts || 0);
    });
    list.innerHTML = sorted.map(function (it) {
      var pts = it.pts || 0;
      var pct = Math.round(pts / MAX * 100);
      return '<div class="weight-row">' +
        '<span class="weight-name">' + esc(it.name) + '</span>' +
        '<span class="weight-pts">' + pts + ' 分</span>' +
        '<div class="weight-track"><i style="width:' + pct + '%"></i></div>' +
      '</div>';
    }).join('');
  }

  function compute() {
    var total = 0;
    var done = 0;
    var details = [];
    var values = [];
    var scores = {};
    var filled = {};

    ITEMS.forEach(function (it) {
      var pts = 0;
      var valueText = '';
      var isFilled = false;

      if (it.group === 'lab') {
        var raw = state.lab[it.id];
        var num = Number(raw);
        var valid = raw !== '' && raw !== null && isFinite(num) && num >= 0;
        if (valid) {
          isFilled = true;
          done++;
          valueText = num + ' ' + it.unit;
          if (it.test(num)) { pts = it.pts; }
        } else {
          valueText = '未填写';
        }
      } else {
        var sel = state.cli[it.id];
        if (sel !== null && sel !== undefined && it.options[sel]) {
          isFilled = true;
          done++;
          valueText = it.options[sel].label;
          pts = it.options[sel].pts;
        } else {
          valueText = '未选择';
        }
      }

      total += pts;
      scores[it.id] = pts;
      filled[it.id] = isFilled;
      values.push({ id: it.id, name: it.name, valueText: valueText, pts: pts });
      if (pts > 0) {
        details.push({ id: it.id, name: it.name, pts: pts, valueText: valueText });
      }
    });

    details.sort(function (a, b) { return b.pts - a.pts; });
    var risk = done < 9 ? 'pending' : (total < LOW_CUT ? 'low' : (total <= HIGH_CUT ? 'mid' : 'high'));
    return { total: total, done: done, risk: risk, details: details, values: values, scores: scores, filled: filled };
  }

  function gapText(result) {
    if (result.done < 9) { return '距完成评估还差 ' + (9 - result.done) + ' 项'; }
    if (result.risk === 'low') { return '距中危阈值还差 ' + (LOW_CUT - result.total) + ' 分'; }
    if (result.risk === 'mid') { return '距高危阈值还差 ' + (HIGH_CUT - result.total) + ' 分'; }
    return '已超出高危阈值 ' + (result.total - HIGH_CUT) + ' 分';
  }

  function buildPrintReport(result) {
    var risk = RISK_TEXT[result.risk];
    var rows = result.values.map(function (v) {
      return '<tr><td>' + esc(v.name) + '</td><td>' + esc(v.valueText) + '</td><td>' + v.pts + '</td></tr>';
    }).join('');
    var advice = ADVICE[result.risk].map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('');
    return '<h1>ICU 肺癌患者 VTE 风险评估报告</h1>' +
      '<div class="p-sub">床旁风险评估量表 · 生成时间：' + esc(new Date().toLocaleString('zh-CN')) + '</div>' +
      '<table><thead><tr><th>评估项目</th><th>录入值 / 选择</th><th>得分</th></tr></thead><tbody>' + rows +
      '<tr><th>总分</th><th>满分 101 分</th><th>' + result.total + '</th></tr></tbody></table>' +
      '<div class="p-risk"><b>风险等级：' + esc(risk.title) + '</b><br>' + esc(risk.desc) +
      '<ul>' + advice + '</ul></div>' +
      '<div class="p-foot">声明：本报告由科研教学演示工具生成，仅供临床辅助评估，不能替代医师的专业诊断与决策。计分界值：PTT ≥34.47 s、肌酐 ＜0.79 mg/dL、PLT ≤135.50 ×10⁹/L、WBC ≤2.05 ×10⁹/L 时计分；呼吸衰竭/房颤房扑「有」各 9 分，使用血管活性药物 4 分，未使用抗血小板药物 4 分，无心力衰竭 1 分。＜46 低危，46–66.5 中危，＞66.5 高危。</div>';
  }

  function reportText(result) {
    var risk = RISK_TEXT[result.risk];
    var rows = result.values.map(function (v) {
      return v.name + '：' + v.valueText + ' → ' + v.pts + ' 分';
    }).join('\n');
    return 'ICU 肺癌 VTE 风险评估结果\n' +
      '生成时间：' + new Date().toLocaleString('zh-CN') + '\n' +
      '总分：' + result.total + ' / ' + MAX + '\n' +
      '风险等级：' + risk.title + '\n' +
      '完成情况：' + result.done + ' / 9\n' +
      '------------------------\n' + rows + '\n' +
      '------------------------\n' +
      '参考建议：\n' + ADVICE[result.risk].map(function (a, i) { return (i + 1) + '. ' + a; }).join('\n') + '\n' +
      '声明：仅供临床辅助评估，不能替代医师的专业诊断与决策。';
  }

  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* 本地存储不可用时静默跳过 */ }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) { return false; }
      var saved = JSON.parse(raw);
      if (!saved || !saved.lab || !saved.cli) { return false; }
      ITEMS.forEach(function (it) {
        if (it.group === 'lab') {
          var v = saved.lab[it.id];
          state.lab[it.id] = (typeof v === 'string' || typeof v === 'number') ? String(v) : '';
        } else {
          var idx = saved.cli[it.id];
          state.cli[it.id] = (typeof idx === 'number' && idx >= 0 && idx < it.options.length) ? idx : null;
        }
      });
      return true;
    } catch (e) { return false; }
  }

  function update() {
    var result = compute();
    var risk = RISK_TEXT[result.risk];

    ITEMS.forEach(function (it) {
      var chip = $('chip-' + it.id);
      var row = $('item-' + it.id);
      var pts = result.scores[it.id];
      if (chip) {
        chip.textContent = !result.filled[it.id] ? (it.group === 'lab' ? '待填' : '待选') : (pts > 0 ? '+' + pts + ' 分' : '0 分');
        chip.classList.toggle('active', pts > 0);
      }
      if (row) { row.classList.toggle('scored', pts > 0); }
    });

    $('totalScore').textContent = result.total;
    $('progressPill').textContent = '已完成 ' + result.done + ' / 9';
    $('progressFill').style.width = (result.done / 9 * 100) + '%';
    $('progressTrack').setAttribute('aria-valuenow', String(result.done));

    var deg = Math.min(360, result.total / MAX * 360);
    $('ring').style.background = 'conic-gradient(var(--brand) ' + deg + 'deg, #e2e8f0 ' + deg + 'deg)';
    $('ring').setAttribute('aria-label', '完成度 ' + Math.round(result.done / 9 * 100) + '%');
    $('ringText').textContent = Math.round(result.done / 9 * 100) + '%';
    $('gaugeMarker').style.left = Math.min(100, result.total / MAX * 100) + '%';

    var banner = $('riskBanner');
    banner.className = 'risk-banner ' + result.risk;
    $('riskIcon').textContent = risk.icon;
    $('riskTitle').textContent = risk.title;
    $('riskDesc').textContent = risk.desc;
    $('gapNote').textContent = gapText(result);
    $('totalScore').style.color = result.risk === 'pending' ? 'var(--ink)' :
      (result.risk === 'low' ? 'var(--low)' : (result.risk === 'mid' ? 'var(--mid)' : 'var(--high)'));

    var details = result.details;
    $('detailCount').textContent = details.length ? details.length + ' 项得分' : '暂无得分项';
    $('breakdown').innerHTML = details.length
      ? details.map(function (d) {
          return '<div class="bd-row"><span class="bd-name">' + esc(d.name) + '</span>' +
            '<div class="bd-bar"><i style="width:' + Math.round(d.pts / 39 * 100) + '%"></i></div>' +
            '<span class="bd-pts">+' + d.pts + '</span></div>';
        }).join('') + '<div class="bd-row" style="margin-top:4px;border-top:1px dashed var(--line);padding-top:8px">' +
        '<span class="bd-name">合计</span><div></div><span class="bd-pts">' + result.total + '</span></div>'
      : '<div class="bd-empty">暂无得分项目，录入指标后将在此显示。</div>';

    $('advice').innerHTML = ADVICE[result.risk].map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('');
    $('printReport').innerHTML = buildPrintReport(result);
    saveState();
  }

  function syncUI() {
    ITEMS.forEach(function (it) {
      if (it.group === 'lab') {
        var input = $('input-' + it.id);
        if (input) { input.value = state.lab[it.id] || ''; }
      } else {
        document.querySelectorAll('.choice[data-id="' + it.id + '"]').forEach(function (b, idx) {
          var on = state.cli[it.id] === idx;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', String(on));
        });
      }
    });
    update();
  }

  function showToast(message) {
    var toast = $('toast');
    toast.textContent = message;
    toast.classList.add('show');
    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2600);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        ok ? resolve() : reject(new Error('copy failed'));
      } catch (e) {
        document.body.removeChild(ta);
        reject(e);
      }
    });
  }

  function bindActions() {
    document.querySelectorAll('[data-example]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-example');
        var preset = EXAMPLES[name];
        if (!preset) { return; }
        state = blankState();
        ITEMS.forEach(function (it) {
          if (it.group === 'lab') { state.lab[it.id] = preset[it.id] !== undefined ? preset[it.id] : ''; }
          else { state.cli[it.id] = typeof preset[it.id] === 'number' ? preset[it.id] : null; }
        });
        syncUI();
        showToast('已填入' + btn.textContent);
      });
    });

    $('clearBtn').addEventListener('click', function () {
      state = blankState();
      syncUI();
      showToast('已清空全部指标');
    });

    $('copyBtn').addEventListener('click', function () {
      var result = compute();
      copyText(reportText(result)).then(function () {
        showToast('结果已复制到剪贴板');
      }).catch(function () {
        showToast('复制失败，请使用打印报告功能');
      });
    });

    $('printBtn').addEventListener('click', function () { window.print(); });

    var links = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
    var sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) { return; }
      ticking = true;
      requestAnimationFrame(function () {
        var current = -1;
        sections.forEach(function (sec, idx) {
          if (sec && sec.getBoundingClientRect().top <= 130) { current = idx; }
        });
        links.forEach(function (a, idx) { a.classList.toggle('active', idx === current); });
        ticking = false;
      });
    }, { passive: true });
  }

  function init() {
    state = blankState();
    renderItems();
    renderGuide();
    renderWeights();
    loadState();
    syncUI();
    bindActions();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
