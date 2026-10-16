(() => {
  const data = window.ASSESSMENT_DATA;
  const storageKey = "ai-maturity-assessment-mvp-v3";
  const state = { page: "home", role: data.roles[0], theme: "全部主题", dashboardRole: "全部角色", dashboardTheme: "全部主题", expandedTheme: null, workflowStep: null, toast: "", scorePreview: {}, showSubmissionComplete: false, themesExpanded: false, radarHoverTheme: null };
  const app = document.querySelector("#app");

  const read = () => JSON.parse(localStorage.getItem(storageKey) || "{\"roles\":{}}");
  const write = (value) => localStorage.setItem(storageKey, JSON.stringify(value));
  const roleState = (role) => read().roles?.[role] || { answers: {}, submitted: false };
  const escaped = (value) => String(value ?? "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));
  const shortRole = (role) => role.replace("/", " / ");
  const maturity = (score) => data.maturityLevels[Math.max(0, Math.min(4, Math.round(score || 1) - 1))];

  function saveRole(role, patch) {
    const saved = read();
    saved.roles ||= {};
    saved.roles[role] = { ...roleState(role), ...patch };
    write(saved);
  }

  function questionsFor(role) { return data.questions.filter((question) => question.roles.includes(role)); }
  function themeQuestionCount(role, theme) { return questionsFor(role).filter((question) => question.theme === theme).length; }
  function filteredQuestions() {
    const questions = questionsFor(state.role);
    return state.theme === "全部主题" ? questions : questions.filter((question) => question.theme === state.theme);
  }
  function completedFor(role) {
    const answers = roleState(role).answers || {};
    return questionsFor(role).filter((question) => answers[question.id]).length;
  }
  function roleLabel() { return state.role || data.roles[0]; }

  function nav() {
    const links = [["home", "方法论首页"], ["questionnaire", "问卷中心"], ["dashboard", "结果仪表盘"]];
    return `<div class="shell"><header class="topbar"><div class="brand"><span class="brand-mark"></span><span>AI Maturity Assessment</span></div><nav class="top-nav">${links.map(([id,label]) => `<button class="nav-button ${state.page === id ? "active" : ""}" data-page="${id}">${label}</button>`).join("")}</nav></header><div class="subbar"><span class="eyebrow">Enterprise intelligence / maturity framework</span><div class="subnav">${state.page !== "home" ? `<span class="small">当前角色：${escaped(shortRole(roleLabel()))}</span>` : `<span class="small">6 大主题 · 5 级成熟度 · ${data.questions.length} 项准则</span>`}</div></div><main class="page">${page()}</main></div>${state.toast ? `<div class="toast">${escaped(state.toast)}</div>` : ""}`;
  }

  function home() {
    const workflow = [
      ["选择角色", "确认参与评估的业务与职能视角"],
      ["填写问卷", "依据成熟度定义完成逐题自评"],
      ["保存草稿", "支持分阶段收集与持续补充"],
      ["提交问卷", "将已确认回答纳入正式评估"],
      ["生成结果", "汇总六维得分与关键能力差距"],
    ];
    return `<section class="hero glass"><div><span class="eyebrow">AI Maturity Assessment</span><h1>看清 AI 能力的<br><em>下一条轨道</em></h1><p class="lead">以统一方法论连接战略、场景、人才、治理、技术与数据，让每一个部门的 AI 落地准备度都可被衡量、理解和推进。</p><div class="inline"><button class="primary" data-page="questionnaire">开始评估</button><button class="secondary" data-scroll="framework">浏览方法论</button></div></div><div class="orbit"><div class="orbit-core">AI<br>Maturity</div>${data.themes.map((theme) => `<div class="orbit-node">${escaped(theme)}</div>`).join("")}</div></section><section id="framework" class="section"><div class="section-head"><div><span class="eyebrow">Six dimensions</span><h2>六大评估主题</h2></div><span class="small">悬浮查看二级维度</span></div><div class="theme-grid">${data.themes.map((theme, index) => themeCard(theme, index)).join("")}</div></section><section class="section"><div class="section-head"><div><span class="eyebrow">Maturity model</span><h2>五级成熟度定义</h2></div></div><div class="levels">${data.maturityLevels.map((level) => `<article class="level glass"><div class="level-score">0${level.score}</div><h3>${level.name}</h3><p class="small">${level.summary}</p></article>`).join("")}</div></section><section class="section"><div class="section-head"><div><span class="eyebrow">Assessment journey</span><h2>评估流程</h2></div><span class="small">悬浮或点击节点，查看各阶段说明</span></div><div class="workflow glass">${workflow.map(([name, detail], index) => `<button class="workflow-step ${state.workflowStep === index ? "active" : ""}" data-action="workflow-step" data-workflow-step="${index}" aria-pressed="${state.workflowStep === index}"><span class="workflow-node">0${index + 1}</span><span class="workflow-copy"><b>${name}</b><small>${detail}</small></span></button>`).join("")}</div></section>`;
  }

  function themeCard(theme, index) {
    const dimensions = secondaryDimensions(theme);
    const isExpanded = state.expandedTheme === theme;
    return `<article class="theme-card glass ${isExpanded ? "expanded" : ""}" tabindex="0"><div class="theme-index">0${index + 1}</div><h3>${escaped(theme)}</h3><p class="theme-description">${escaped(themeDescription(theme))}</p><button class="theme-disclosure" data-action="theme-details" data-theme-detail="${escaped(theme)}" aria-expanded="${isExpanded}">二级维度 <span>${dimensions.length}</span></button><div class="theme-secondary"><div class="secondary-label">对应二级维度</div><div class="dimension-chips">${dimensions.map((dimension) => `<span>${escaped(dimension)}</span>`).join("")}</div></div></article>`;
  }

  function questionnaire() {
    const questions = filteredQuestions();
    const answerState = roleState(state.role);
    const total = questionsFor(state.role).length;
    const complete = completedFor(state.role);
    const pct = total ? Math.round((complete / total) * 100) : 0;
    const themeLinks = data.themes.map((theme) => {
      const count = themeQuestionCount(state.role, theme);
      return count ? `<button class="theme-link related ${state.theme === theme ? "active" : ""}" data-theme="${escaped(theme)}"><span>${escaped(theme)}</span><b>(${count})</b></button>` : `<span class="theme-link unavailable" aria-disabled="true"><span>${escaped(theme)}</span><i>不涉及</i></span>`;
    }).join("");
    const sidebar = `<aside class="sidebar glass"><div class="side-label">评估主题</div><button class="theme-link theme-menu ${state.theme === "全部主题" ? "active" : ""}" data-action="toggle-theme-menu" aria-expanded="${state.themesExpanded}"><span>全部主题 <b>(${total})</b></span><i>${state.themesExpanded ? "收起" : "展开"} <em>${state.themesExpanded ? "−" : "+"}</em></i></button><div class="theme-submenu ${state.themesExpanded ? "expanded" : ""}">${themeLinks}</div></aside>`;
    if (state.showSubmissionComplete && answerState.submitted) return `<div class="section-head"><div><span class="eyebrow">Questionnaire center</span><h2>按主责角色完成自评</h2></div><div class="role-picker"><select id="role-select">${data.roles.map((role) => `<option ${role === state.role ? "selected" : ""}>${escaped(role)}</option>`).join("")}</select></div></div><div class="workspace questionnaire-complete-layout">${sidebar}<section class="submission-complete glass"><span class="eyebrow">Submission complete</span><h3>感谢你的回答</h3><p>「${escaped(shortRole(roleLabel()))}」的问卷已提交，评估结果已同步更新至结果仪表盘。</p><div class="completion-summary"><span>完成题数</span><b>${complete} <small>/ ${total}</small></b></div><div class="actions"><button class="primary" data-action="edit-questionnaire">返回修改问卷</button></div><p class="notice">如修改任一评分，请重新提交该角色问卷后再查看正式结果。</p></section></div>`;
    return `<div class="section-head"><div><span class="eyebrow">Questionnaire center</span><h2>按主责角色完成自评</h2></div><div class="role-picker"><select id="role-select">${data.roles.map((role) => `<option ${role === state.role ? "selected" : ""}>${escaped(role)}</option>`).join("")}</select></div></div><div class="workspace">${sidebar}<section class="question-list">${questions.length ? questions.map((question, index) => questionCard(question, index, answerState.answers?.[question.id])).join("") : `<div class="glass empty">当前角色在此主题下暂无评估题目。</div>`}</section><aside class="status-panel glass"><span class="eyebrow">填写进度</span><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><div class="stat"><span class="small">已完成</span><b>${complete} <span class="small">/ ${total}</span></b></div><div class="stat"><span class="small">当前状态</span><b>${answerState.submitted ? "已提交" : "草稿中"}</b></div><div class="actions"><button class="secondary" data-action="save">保存草稿</button><button class="primary" data-action="submit">提交问卷</button></div><p class="notice">仅纳入该角色主责题目；提交后评分将计入仪表盘结果。</p></aside></div>`;
  }

  function questionCard(question, index, answer) {
    const previewScore = state.scorePreview[question.id] || answer;
    const previewLevel = previewScore ? question.levels[previewScore - 1] : "";
    const previewName = previewScore ? data.maturityLevels[previewScore - 1].name : "";
    return `<article class="question-card glass"><div class="question-meta"><span>${String(index + 1).padStart(2,"0")}</span><span class="pill">${escaped(question.theme)}</span><span class="pill ${question.necessity === "强" ? "strong" : ""}">${question.necessity}必要性 · 权重 ${question.weight}</span></div><div class="question-text">${escaped(question.question)}</div><div class="score-grid">${question.levels.map((_, scoreIndex) => `<button class="score-option ${answer === scoreIndex + 1 ? "selected" : ""}" data-question="${question.id}" data-score="${scoreIndex + 1}" data-preview-score="${scoreIndex + 1}"><b>${scoreIndex + 1}</b><span>${escaped(data.maturityLevels[scoreIndex].name)}</span></button>`).join("")}</div><div class="score-description-panel ${previewScore ? "has-value" : ""}"><span>当前成熟度说明</span>${previewScore ? `<div><b>${previewScore} 分 · ${escaped(previewName)}</b><p>${escaped(previewLevel)}</p></div>` : `<p>请选择或悬浮一个成熟度等级，查看对应的完整评分描述。</p>`}</div></article>`;
  }

  function dashboard() {
    const result = calculate();
    const submittedRoles = data.roles.filter((role) => roleState(role).submitted);
    const overall = result.overall;
    const hoverTheme = state.radarHoverTheme;
    const tooltip = hoverTheme && result.themeScores[hoverTheme] ? `<div class="radar-tooltip"><span>${escaped(hoverTheme)}</span><b>${result.themeScores[hoverTheme].toFixed(1)} <small>/ 5</small></b><p>已提交角色 ${result.themeContributors[hoverTheme]} · 有效回答 ${result.themeAnswerCounts[hoverTheme]}</p></div>` : "";
    return `<div class="section-head"><div><span class="eyebrow">Results dashboard</span><h2>成熟度结果仪表盘</h2></div><div class="role-picker"><select id="dashboard-role"><option value="全部角色" ${state.dashboardRole === "全部角色" ? "selected" : ""}>全部角色</option>${data.roles.map((role) => `<option ${role === state.dashboardRole ? "selected" : ""}>${escaped(role)}</option>`).join("")}</select><select id="dashboard-theme"><option ${state.dashboardTheme === "全部主题" ? "selected" : ""}>全部主题</option>${data.themes.map((theme) => `<option ${theme === state.dashboardTheme ? "selected" : ""}>${escaped(theme)}</option>`).join("")}</select></div></div>${!submittedRoles.length ? `<section class="glass empty"><h3>尚无正式结果</h3><p>提交至少一份角色问卷后，系统将在此计算成熟度结果。</p><button class="primary" data-action="demo">加载演示数据</button></section>` : `<div class="dashboard-top"><article class="metric glass"><span class="eyebrow">整体成熟度</span><div class="metric-value">${overall ? overall.toFixed(1) : "—"}<span class="metric-unit">/ 5</span></div><h3>${overall ? maturity(overall).name : "等待数据"}</h3><p class="small">基于 ${submittedRoles.length} 个已提交角色的评分</p></article><article class="radar-card glass"><span class="eyebrow">Six-dimensional profile</span><canvas id="radar" width="700" height="500"></canvas>${tooltip}</article><article class="metric glass"><span class="eyebrow">已提交角色</span><div class="metric-value">${submittedRoles.length}<span class="metric-unit">/ ${data.roles.length}</span></div><h3>评估参与进度</h3><p class="small">仅已提交问卷纳入正式结果</p></article></div><div class="dash-grid"><article class="list-card glass"><span class="eyebrow">Theme scores</span><div class="theme-score-list">${data.themes.map((theme) => `<div class="theme-score"><span>${escaped(theme)}</span><b>${result.themeScores[theme] ? result.themeScores[theme].toFixed(1) : "—"}</b></div>`).join("")}</div></article><article class="list-card glass"><span class="eyebrow">Role completion</span><div class="theme-score-list">${data.roles.map((role) => `<div class="theme-score"><span>${escaped(shortRole(role))}</span><b>${completedFor(role)}/${questionsFor(role).length}（已提交 ${roleState(role).submitted ? 1 : 0}）</b></div>`).join("")}</div></article><article class="list-card glass"><span class="eyebrow">优势能力 · ≥ 4.0</span><p class="card-hint">成熟度较高、可进一步沉淀和复制的能力项</p>${result.strengths.length ? result.strengths.slice(0,6).map(resultRow).join("") : `<div class="empty">暂无优势能力项</div>`}</article><article class="list-card glass"><span class="eyebrow">优先提升项 · ≤ 2.0</span><p class="card-hint">成熟度较低、建议优先投入改善的能力项</p>${result.gaps.length ? result.gaps.slice(0,6).map(resultRow).join("") : `<div class="empty">暂无优先提升项</div>`}</article></div>`}`;
  }

  function resultRow(item) { return `<div class="result-row"><span class="score-tag">${item.score.toFixed(1)}</span><strong>${escaped(item.question.dimension)}</strong><small>${escaped(item.question.theme)} · ${escaped(item.question.question)}</small></div>`; }
  function themeDescription(theme) { return ({ "AI战略": "企业是否将 AI 纳入战略议程，明确愿景、路线图、资源投入与价值目标，并在高层形成共识与持续推动。", "场景与运营": "企业能否从业务中系统发现 AI 场景，并将其从创意推进至试点、产品化与规模化落地，形成价值闭环。", "人才与组织变革": "企业是否具备匹配 AI 发展的人才体系、组织机制与文化土壤，推动全员能力升级与人机协作落地。", "可信AI治理": "企业能否对 AI 进行风险分级、合规管控、责任界定与持续监控，确保 AI 安全、可信、负责任地运行。", "AI技术、架构与生态": "企业是否建立支撑 AI 规模化应用的平台、架构、模型工具链与工程化能力，并有效管理技术生态。", "数据与知识库治理": "企业是否具备高质量、可治理、可检索的数据与知识资产，为 AI 应用提供可靠的“燃料”与“记忆”。" }[theme] || "企业级 AI 能力评估"); }
  function secondaryDimensions(theme) { return [...new Set(data.questions.filter((question) => question.theme === theme).map((question) => question.secondary).filter(Boolean))]; }
  function page() { return state.page === "home" ? home() : state.page === "questionnaire" ? questionnaire() : dashboard(); }

  function calculate() {
    const roleFilter = state.dashboardRole === "全部角色" ? null : state.dashboardRole;
    const themeFilter = state.dashboardTheme === "全部主题" ? null : state.dashboardTheme;
    const relevant = data.questions.filter((question) => (!themeFilter || question.theme === themeFilter) && (!roleFilter || question.roles.includes(roleFilter)));
    const answersByQuestion = new Map();
    const questionById = new Map(data.questions.map((question) => [question.id, question]));
    const relevantIds = new Set(relevant.map((question) => question.id));
    const themeContributorSets = Object.fromEntries(data.themes.map((theme) => [theme, new Set()]));
    data.roles.forEach((role) => {
      const response = roleState(role);
      if (!response.submitted || (roleFilter && role !== roleFilter)) return;
      Object.entries(response.answers || {}).forEach(([id, score]) => {
        if (!relevantIds.has(id)) return;
        const arr = answersByQuestion.get(id) || []; arr.push(score); answersByQuestion.set(id, arr);
        themeContributorSets[questionById.get(id).theme].add(role);
      });
    });
    const scored = relevant.filter((question) => answersByQuestion.has(question.id)).map((question) => ({ question, score: answersByQuestion.get(question.id).reduce((sum, value) => sum + value, 0) / answersByQuestion.get(question.id).length }));
    const weighted = (items) => { const weight = items.reduce((sum, item) => sum + item.question.weight, 0); return weight ? items.reduce((sum, item) => sum + item.score * item.question.weight, 0) / weight : 0; };
    const themeScores = Object.fromEntries(data.themes.map((theme) => [theme, weighted(scored.filter((item) => item.question.theme === theme))]));
    const themeContributors = Object.fromEntries(data.themes.map((theme) => [theme, themeContributorSets[theme].size]));
    const themeAnswerCounts = Object.fromEntries(data.themes.map((theme) => [theme, scored.filter((item) => item.question.theme === theme).length]));
    return { overall: weighted(scored), themeScores, themeContributors, themeAnswerCounts, strengths: scored.filter((item) => item.score >= 4).sort((a,b) => b.score-a.score), gaps: scored.filter((item) => item.score <= 2).sort((a,b) => a.score-b.score) };
  }

  function drawRadar() {
    const canvas = document.querySelector("#radar"); if (!canvas) return;
    const context = canvas.getContext("2d"); const rect = canvas.getBoundingClientRect(); const scale = window.devicePixelRatio || 1;
    canvas.width = rect.width * scale; canvas.height = rect.height * scale; context.scale(scale, scale);
    const width = rect.width, height = rect.height, cx = width / 2, cy = height / 2 + 6, radius = Math.min(width, height) * .34, themes = data.themes, results = calculate().themeScores;
    context.clearRect(0,0,width,height); context.font = "12px Inter, PingFang SC"; context.textAlign = "center";
    for (let ring = 1; ring <= 5; ring++) { context.beginPath(); themes.forEach((_, i) => { const angle = -Math.PI/2 + i*Math.PI*2/themes.length; const x = cx + Math.cos(angle)*radius*ring/5; const y = cy + Math.sin(angle)*radius*ring/5; i ? context.lineTo(x,y) : context.moveTo(x,y); }); context.closePath(); context.strokeStyle = "rgba(120,167,221,.18)"; context.stroke(); }
    themes.forEach((theme, i) => { const angle = -Math.PI/2+i*Math.PI*2/themes.length; const x = cx+Math.cos(angle)*radius, y=cy+Math.sin(angle)*radius; context.beginPath();context.moveTo(cx,cy);context.lineTo(x,y);context.strokeStyle="rgba(120,167,221,.2)";context.stroke(); const tx=cx+Math.cos(angle)*(radius+34), ty=cy+Math.sin(angle)*(radius+34); context.fillStyle="#bdc8d9";context.fillText(theme.length>8?theme.slice(0,8)+"…":theme,tx,ty); const value = results[theme]; if (value) { context.fillStyle="#f2c66d"; context.font = "600 12px Inter, PingFang SC"; context.fillText(value.toFixed(1), tx, ty + 16); context.font = "12px Inter, PingFang SC"; } });
    context.beginPath(); themes.forEach((theme, i) => { const angle=-Math.PI/2+i*Math.PI*2/themes.length, value=results[theme] || 0, x=cx+Math.cos(angle)*radius*value/5, y=cy+Math.sin(angle)*radius*value/5; i?context.lineTo(x,y):context.moveTo(x,y); }); context.closePath(); context.fillStyle="rgba(242,198,109,.18)";context.fill();context.strokeStyle="#f2c66d";context.lineWidth=2;context.stroke();
    themes.forEach((theme, i) => { const value = results[theme] || 0; if (!value) return; const angle=-Math.PI/2+i*Math.PI*2/themes.length, x=cx+Math.cos(angle)*radius*value/5, y=cy+Math.sin(angle)*radius*value/5; context.beginPath();context.arc(x,y,state.radarHoverTheme === theme ? 5 : 3,0,Math.PI*2);context.fillStyle=state.radarHoverTheme === theme ? "#fff1c9" : "#f2c66d";context.fill(); });
  }

  function demoData() { const saved = { roles: {} }; data.roles.forEach((role, roleIndex) => { const answers = {}; questionsFor(role).forEach((question, index) => { answers[question.id] = 1 + ((index + roleIndex * 2) % 5); }); saved.roles[role] = { answers, submitted: roleIndex < 6 }; }); write(saved); state.toast = "已加载演示数据"; state.page = "dashboard"; render(); }
  function render() { app.innerHTML = nav(); drawRadar(); if (state.toast) setTimeout(() => { state.toast = ""; render(); }, 1800); }

  app.addEventListener("click", (event) => {
    const button = event.target.closest("button"); if (!button) return;
    if (button.dataset.page) { state.page = button.dataset.page; state.theme = "全部主题"; state.showSubmissionComplete = false; render(); return; }
    if (button.dataset.action === "toggle-theme-menu") { state.themesExpanded = !state.themesExpanded; state.theme = "全部主题"; render(); return; }
    if (button.dataset.theme) { state.theme = button.dataset.theme; state.themesExpanded = true; render(); return; }
    if (button.dataset.scroll) { document.querySelector(`#${button.dataset.scroll}`)?.scrollIntoView({ behavior: "smooth" }); return; }
    if (button.dataset.action === "theme-details") { state.expandedTheme = state.expandedTheme === button.dataset.themeDetail ? null : button.dataset.themeDetail; render(); return; }
    if (button.dataset.action === "workflow-step") { state.workflowStep = state.workflowStep === Number(button.dataset.workflowStep) ? null : Number(button.dataset.workflowStep); render(); return; }
    if (button.dataset.question) { const role = roleState(state.role); state.scorePreview[button.dataset.question] = Number(button.dataset.score); state.showSubmissionComplete = false; saveRole(state.role, { answers: { ...role.answers, [button.dataset.question]: Number(button.dataset.score) }, submitted: false }); render(); return; }
    if (button.dataset.action === "save") { state.toast = "草稿已保存"; render(); return; }
    if (button.dataset.action === "submit") { const total = questionsFor(state.role).length; const complete = completedFor(state.role); if (complete < total) { state.toast = `请先完成全部 ${total} 道题目`; render(); return; } saveRole(state.role, { submitted: true }); state.showSubmissionComplete = true; state.scorePreview = {}; render(); return; }
    if (button.dataset.action === "edit-questionnaire") { state.showSubmissionComplete = false; render(); return; }
    if (button.dataset.action === "demo") demoData();
  });
  app.addEventListener("pointerover", (event) => { const option = event.target.closest("button[data-preview-score]"); if (!option || state.scorePreview[option.dataset.question] === Number(option.dataset.previewScore)) return; state.scorePreview[option.dataset.question] = Number(option.dataset.previewScore); render(); });
  app.addEventListener("focusin", (event) => { const option = event.target.closest("button[data-preview-score]"); if (!option || state.scorePreview[option.dataset.question] === Number(option.dataset.previewScore)) return; state.scorePreview[option.dataset.question] = Number(option.dataset.previewScore); render(); });
  app.addEventListener("pointermove", (event) => {
    const canvas = event.target.closest("#radar"); if (!canvas) return;
    const rect = canvas.getBoundingClientRect(), x = event.clientX - rect.left, y = event.clientY - rect.top;
    const result = calculate(), cx = rect.width / 2, cy = rect.height / 2 + 6, radius = Math.min(rect.width, rect.height) * .34;
    const theme = data.themes.find((item, index) => { const value = result.themeScores[item] || 0, angle = -Math.PI / 2 + index * Math.PI * 2 / data.themes.length, px = cx + Math.cos(angle) * radius * value / 5, py = cy + Math.sin(angle) * radius * value / 5; return value && Math.hypot(x - px, y - py) < 24; }) || null;
    if (theme !== state.radarHoverTheme) { state.radarHoverTheme = theme; render(); }
  });
  app.addEventListener("pointerleave", (event) => { if (event.target.closest("#radar") && state.radarHoverTheme) { state.radarHoverTheme = null; render(); } }, true);
  app.addEventListener("change", (event) => { if (event.target.id === "role-select") { state.role = event.target.value; state.theme = "全部主题"; state.scorePreview = {}; state.showSubmissionComplete = false; state.themesExpanded = false; render(); } if (event.target.id === "dashboard-role") { state.dashboardRole = event.target.value; state.radarHoverTheme = null; render(); } if (event.target.id === "dashboard-theme") { state.dashboardTheme = event.target.value; state.radarHoverTheme = null; render(); } });
  render();
})();
