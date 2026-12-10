(function () {
  "use strict";
  var C = window.PlannerEstudoCore;
  var KEY = "luduran-planner-sessoes-estudo-v1";
  var state = load();
  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (raw && Array.isArray(raw.subjects) && Array.isArray(raw.sessions)) {
        raw.intervals = C.normalizeIntervals(raw.intervals).length ? C.normalizeIntervals(raw.intervals) : [1, 7, 15, 30];
        return raw;
      }
    } catch (e) { /* Eu começo limpo se o navegador bloquear ou corromper o registro. */ }
    return { subjects: [], sessions: [], intervals: [1, 7, 15, 30] };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { alert("Eu não consegui salvar neste navegador. Exporte o CSV para não perder os dados."); } }
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function br(iso) { return iso ? iso.split("-").reverse().join("/") : "sem data"; }
  function el(name) { return document.getElementById(name); }
  var esc = C.escapeHtml;

  function render() {
    var agora = today();
    var s = C.summary(state.subjects, state.sessions, agora);
    var cards = [
      [s.streak, "dias seguidos estudados"], [C.formatMinutes(s.totalMinutes), "estudados no total"],
      [s.doneSessions, "sessões realizadas"], [s.plannedSessions, "sessões planejadas"],
      [s.overdue, "revisões vencidas"], [s.averageFocus == null ? "sem registro" : String(s.averageFocus).replace(".", ","), "foco médio de 1 a 5"]
    ];
    el("resumo").innerHTML = cards.map(function (c) { return '<div class="numero"><b>' + esc(c[0]) + "</b><span>" + esc(c[1]) + "</span></div>"; }).join("");
    el("intervalos").value = state.intervals.join(", ");
    el("materia-sessao").innerHTML = state.subjects.length
      ? state.subjects.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.name) + "</option>"; }).join("")
      : '<option value="">Cadastre uma matéria primeiro</option>';

    var progress = C.weeklyProgress(state.subjects, state.sessions, agora);
    el("progresso").innerHTML = progress.length ? progress.map(function (p) {
      return '<article class="item"><div class="item-topo"><strong>' + esc(p.name) + "</strong><span>" + p.percent + "% da meta</span></div>" +
        '<div class="barra" role="progressbar" aria-label="Progresso de ' + esc(p.name) + '" aria-valuenow="' + p.percent + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + p.percent + '%"></i></div>' +
        "<p>Semana de " + br(p.start) + " a " + br(p.end) + ": " + C.formatMinutes(p.done) + " feitos de " + C.formatMinutes(p.goal) +
        ". Faltam " + C.formatMinutes(p.remaining) + ". Eu planejei " + C.formatMinutes(p.planned) + " nesta semana.</p>" +
        '<button type="button" data-remover-materia="' + esc(p.subjectId) + '" class="perigo">Remover matéria</button></article>';
    }).join("") : "<p>Eu ainda não cadastrei nenhuma matéria.</p>";

    var vencidas = C.overdueReviews(state.sessions, state.subjects, agora);
    el("vencidas").innerHTML = vencidas.length ? vencidas.map(function (r) {
      return '<article class="item vencida"><strong>' + esc(r.subject) + ": " + esc(r.topic) + "</strong><p>Revisão marcada para " + br(r.nextReview) + ", há " + r.daysLate + (r.daysLate === 1 ? " dia" : " dias") + '.</p><button type="button" data-revisado="' + esc(r.id) + '">Marcar revisão feita</button></article>';
    }).join("") : "<p>Nenhuma revisão vencida nos meus registros.</p>";
    var proximas = C.upcomingReviews(state.sessions, state.subjects, agora, 10);
    el("proximas").innerHTML = proximas.length ? proximas.map(function (r) {
      return '<article class="item"><strong>' + esc(r.subject) + ": " + esc(r.topic) + "</strong><p>" + br(r.nextReview) + "</p></article>";
    }).join("") : "<p>Nenhuma revisão futura marcada.</p>";

    var list = state.sessions.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    el("lista").innerHTML = list.length ? list.map(function (x) {
      return "<tr><td>" + br(x.date) + "</td><td>" + esc(C.subjectName(state.subjects, x.subjectId)) + "</td><td>" + esc(x.topic) +
        "</td><td>" + esc(x.status) + "</td><td>" + C.formatMinutes(x.planned) + "</td><td>" + C.formatMinutes(x.actual) +
        "</td><td>" + esc(x.technique || "não informada") + "</td><td>" + (x.focus == null ? "sem registro" : x.focus) +
        "</td><td>" + (x.nextReview ? br(x.nextReview) + (x.reviewDone ? " (feita)" : "") : "sem data") +
        '</td><td class="sem-imprimir"><button type="button" data-concluir="' + esc(x.id) + '">Realizei</button>' +
        '<button type="button" data-remover="' + esc(x.id) + '" class="perigo">Remover</button></td></tr>';
    }).join("") : '<tr><td colspan="10">Eu ainda não registrei nenhuma sessão.</td></tr>';
  }

  el("form-materia").addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new FormData(event.target);
    var result = C.validateSubject({ name: data.get("name"), weeklyGoal: data.get("weeklyGoal") });
    if (!result.ok) { el("erro-materia").textContent = result.error; return; }
    if (state.subjects.some(function (s) { return s.name.toLowerCase() === result.value.name.toLowerCase(); })) {
      el("erro-materia").textContent = "Eu já tenho uma matéria com este nome."; return;
    }
    el("erro-materia").textContent = "";
    state.subjects.push(Object.assign({ id: id() }, result.value));
    event.target.reset(); save(); render();
  });
  el("form-intervalos").addEventListener("submit", function (event) {
    event.preventDefault();
    var intervals = C.normalizeIntervals(el("intervalos").value);
    if (!intervals.length) { alert("Informe pelo menos um intervalo de 1 a 365 dias."); return; }
    state.intervals = intervals; save(); render();
  });
  el("sugerir").addEventListener("click", function () {
    var form = el("form-sessao");
    var suggestions = C.suggestReviews(form.elements.date.value, state.intervals);
    el("sugestoes").textContent = suggestions.length
      ? "Datas sugeridas pelos meus intervalos: " + suggestions.map(function (s) { return br(s.date) + " (" + s.days + (s.days === 1 ? " dia" : " dias") + ")"; }).join(", ") + ". Eu escolho a que cabe na minha rotina e preencho a próxima revisão."
      : "Informe a data da sessão primeiro.";
    if (suggestions.length && !form.elements.nextReview.value) { form.elements.nextReview.value = suggestions[0].date; }
  });
  el("form-sessao").addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new FormData(event.target);
    var input = {};
    ["date", "subjectId", "topic", "status", "planned", "actual", "technique", "focus", "nextReview"].forEach(function (k) { input[k] = data.get(k); });
    var result = C.validateSession(input, state.subjects);
    if (!result.ok) { el("erro-sessao").textContent = result.error; return; }
    el("erro-sessao").textContent = ""; el("sugestoes").textContent = "";
    state.sessions.push(Object.assign({ id: id() }, result.value));
    event.target.reset(); event.target.elements.date.value = today(); save(); render();
  });
  document.addEventListener("click", function (event) {
    var b = event.target.closest("button"); if (!b) { return; }
    if (b.dataset.remover) { state.sessions = state.sessions.filter(function (s) { return s.id !== b.dataset.remover; }); }
    else if (b.dataset.revisado) { state.sessions.forEach(function (s) { if (s.id === b.dataset.revisado) { s.reviewDone = true; } }); }
    else if (b.dataset.concluir) {
      var session = state.sessions.filter(function (s) { return s.id === b.dataset.concluir; })[0];
      if (!session || session.status === "realizada") { return; }
      var minutes = Number(prompt("Quantos minutos reais eu estudei nesta sessão?", session.planned || 60));
      if (!Number.isFinite(minutes) || minutes < 1) { return; }
      session.status = "realizada"; session.actual = Math.min(1440, Math.round(minutes));
    } else if (b.dataset.removerMateria) {
      if (!confirm("Remover esta matéria e as sessões dela?")) { return; }
      state.subjects = state.subjects.filter(function (s) { return s.id !== b.dataset.removerMateria; });
      state.sessions = state.sessions.filter(function (s) { return s.subjectId !== b.dataset.removerMateria; });
    } else { return; }
    save(); render();
  });
  el("csv").addEventListener("click", function () {
    var blob = new Blob(["\ufeff" + C.toCSV(state.subjects, state.sessions)], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "planner-de-sessoes-de-estudo.csv"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  el("imprimir").addEventListener("click", function () { window.print(); });
  el("limpar").addEventListener("click", function () {
    if (!confirm("Apagar todos os dados deste planner neste navegador?")) { return; }
    state = { subjects: [], sessions: [], intervals: [1, 7, 15, 30] }; save(); render();
  });
  el("exemplo").addEventListener("click", function () {
    if (state.sessions.length && !confirm("Trocar os dados atuais pelo exemplo?")) { return; }
    var t = today();
    state = { intervals: [1, 7, 15, 30],
      subjects: [{ id: "ex1", name: "Matemática", weeklyGoal: 300 }, { id: "ex2", name: "Português", weeklyGoal: 180 }],
      sessions: [
        { id: id(), date: C.addDays(t, -2), subjectId: "ex1", topic: "Funções", status: "realizada", planned: 60, actual: 75, technique: "Questões", focus: 4, nextReview: C.addDays(t, -1), reviewDone: false },
        { id: id(), date: C.addDays(t, -1), subjectId: "ex2", topic: "Interpretação de texto", status: "realizada", planned: 45, actual: 45, technique: "Leitura e questões", focus: 5, nextReview: C.addDays(t, 6), reviewDone: false },
        { id: id(), date: C.addDays(t, 1), subjectId: "ex1", topic: "Geometria", status: "planejada", planned: 90, actual: 0, technique: "", focus: null, nextReview: "", reviewDone: false }
      ] };
    save(); render();
  });
  el("form-sessao").elements.date.value = today();
  render();
})();
