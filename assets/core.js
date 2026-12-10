(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  root.PlannerEstudoCore = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function cleanText(value, max) {
    return String(value == null ? "" : value).trim().replace(/\s+/g, " ").slice(0, max || 120);
  }
  function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) { return false; }
    var p = String(value).split("-").map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return d.getUTCFullYear() === p[0] && d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2];
  }
  function toISO(date) { return date.toISOString().slice(0, 10); }
  function addDays(iso, days) {
    if (!isValidDate(iso)) { return ""; }
    var p = iso.split("-").map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + Number(days || 0)));
    return toISO(d);
  }
  function diffDays(from, to) {
    if (!isValidDate(from) || !isValidDate(to)) { return 0; }
    return Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86400000);
  }
  function weekRange(iso) {
    if (!isValidDate(iso)) { return { start: "", end: "" }; }
    var p = iso.split("-").map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    var offset = (d.getUTCDay() + 6) % 7;
    var start = addDays(iso, -offset);
    return { start: start, end: addDays(start, 6) };
  }
  function positiveInt(value, max) {
    var n = Math.round(Number(value));
    if (!Number.isFinite(n) || n < 0) { return 0; }
    return Math.min(n, max || 100000);
  }
  function normalizeIntervals(value) {
    var list = Array.isArray(value) ? value : String(value || "").split(/[,;\s]+/);
    var seen = {};
    var out = [];
    list.forEach(function (item) {
      var n = Math.round(Number(item));
      if (Number.isFinite(n) && n >= 1 && n <= 365 && !seen[n]) { seen[n] = true; out.push(n); }
    });
    return out.sort(function (a, b) { return a - b; }).slice(0, 8);
  }
  function suggestReviews(date, intervals) {
    if (!isValidDate(date)) { return []; }
    return normalizeIntervals(intervals).map(function (days) {
      return { days: days, date: addDays(date, days) };
    });
  }
  function validateSubject(input) {
    var name = cleanText(input && input.name, 80);
    var goal = positiveInt(input && input.weeklyGoal, 10080);
    if (!name) { return { ok: false, error: "Escreva o nome da matéria." }; }
    if (goal < 1) { return { ok: false, error: "Informe uma meta semanal de pelo menos 1 minuto." }; }
    return { ok: true, value: { name: name, weeklyGoal: goal } };
  }
  function validateSession(input, subjects) {
    input = input || {};
    var ids = (subjects || []).map(function (s) { return s.id; });
    if (!isValidDate(input.date)) { return { ok: false, error: "Informe uma data válida." }; }
    if (ids.indexOf(input.subjectId) === -1) { return { ok: false, error: "Escolha uma matéria cadastrada." }; }
    var topic = cleanText(input.topic, 140);
    if (!topic) { return { ok: false, error: "Escreva o tópico da sessão." }; }
    var status = input.status === "realizada" ? "realizada" : "planejada";
    var planned = positiveInt(input.planned, 1440);
    var actual = positiveInt(input.actual, 1440);
    if (planned < 1 && actual < 1) { return { ok: false, error: "Informe minutos planejados ou reais." }; }
    if (status === "realizada" && actual < 1) { return { ok: false, error: "Em sessão realizada, informe os minutos reais." }; }
    var focus = input.focus === "" || input.focus == null ? null : Math.round(Number(input.focus));
    if (focus !== null && (!Number.isFinite(focus) || focus < 1 || focus > 5)) {
      return { ok: false, error: "O foco autoavaliado vai de 1 a 5." };
    }
    var nextReview = input.nextReview ? String(input.nextReview) : "";
    if (nextReview && !isValidDate(nextReview)) { return { ok: false, error: "A data da próxima revisão não é válida." }; }
    return { ok: true, value: {
      date: input.date, subjectId: input.subjectId, topic: topic, status: status,
      planned: planned, actual: status === "realizada" ? actual : 0,
      technique: cleanText(input.technique, 80), focus: status === "realizada" ? focus : null,
      nextReview: nextReview, reviewDone: Boolean(input.reviewDone)
    } };
  }
  function subjectName(subjects, id) {
    var found = (subjects || []).filter(function (s) { return s.id === id; })[0];
    return found ? found.name : "Matéria removida";
  }
  function weeklyProgress(subjects, sessions, referenceDate) {
    var range = weekRange(referenceDate);
    return (subjects || []).map(function (subject) {
      var inWeek = (sessions || []).filter(function (s) {
        return s.subjectId === subject.id && s.date >= range.start && s.date <= range.end;
      });
      var done = inWeek.filter(function (s) { return s.status === "realizada"; })
        .reduce(function (sum, s) { return sum + positiveInt(s.actual, 1440); }, 0);
      var planned = inWeek.reduce(function (sum, s) { return sum + positiveInt(s.planned, 1440); }, 0);
      var goal = positiveInt(subject.weeklyGoal, 10080);
      return { subjectId: subject.id, name: subject.name, goal: goal, done: done, planned: planned,
        remaining: Math.max(0, goal - done),
        percent: goal ? Math.min(100, Math.round((done / goal) * 100)) : 0,
        start: range.start, end: range.end };
    });
  }
  function studyStreak(sessions, today) {
    if (!isValidDate(today)) { return 0; }
    var days = {};
    (sessions || []).forEach(function (s) {
      if (s.status === "realizada" && positiveInt(s.actual, 1440) > 0 && isValidDate(s.date)) { days[s.date] = true; }
    });
    var cursor = days[today] ? today : addDays(today, -1);
    var count = 0;
    while (days[cursor]) { count += 1; cursor = addDays(cursor, -1); }
    return count;
  }
  function overdueReviews(sessions, subjects, today) {
    return (sessions || []).filter(function (s) {
      return s.status === "realizada" && s.nextReview && !s.reviewDone && s.nextReview < today;
    }).map(function (s) {
      return { id: s.id, date: s.date, subject: subjectName(subjects, s.subjectId), topic: s.topic,
        nextReview: s.nextReview, daysLate: diffDays(s.nextReview, today) };
    }).sort(function (a, b) { return a.nextReview.localeCompare(b.nextReview); });
  }
  function upcomingReviews(sessions, subjects, today, limit) {
    return (sessions || []).filter(function (s) {
      return s.status === "realizada" && s.nextReview && !s.reviewDone && s.nextReview >= today;
    }).map(function (s) {
      return { id: s.id, subject: subjectName(subjects, s.subjectId), topic: s.topic, nextReview: s.nextReview };
    }).sort(function (a, b) { return a.nextReview.localeCompare(b.nextReview); }).slice(0, limit || 10);
  }
  function summary(subjects, sessions, today) {
    var done = (sessions || []).filter(function (s) { return s.status === "realizada"; });
    var focusValues = done.filter(function (s) { return s.focus >= 1 && s.focus <= 5; }).map(function (s) { return s.focus; });
    return {
      subjects: (subjects || []).length,
      plannedSessions: (sessions || []).filter(function (s) { return s.status === "planejada"; }).length,
      doneSessions: done.length,
      totalMinutes: done.reduce(function (sum, s) { return sum + positiveInt(s.actual, 1440); }, 0),
      streak: studyStreak(sessions, today),
      overdue: overdueReviews(sessions, subjects, today).length,
      averageFocus: focusValues.length ? Math.round((focusValues.reduce(function (a, b) { return a + b; }, 0) / focusValues.length) * 10) / 10 : null
    };
  }
  function csvCell(value) {
    var text = String(value == null ? "" : value);
    if (/^[=+\-@]/.test(text)) { text = "'" + text; }
    return '"' + text.replace(/"/g, '""') + '"';
  }
  function toCSV(subjects, sessions) {
    var rows = [["Data", "Matéria", "Tópico", "Situação", "Minutos planejados", "Minutos reais", "Técnica", "Foco de 1 a 5", "Próxima revisão", "Revisão feita"]];
    (sessions || []).slice().sort(function (a, b) { return a.date.localeCompare(b.date); }).forEach(function (s) {
      rows.push([s.date, subjectName(subjects, s.subjectId), s.topic, s.status, s.planned, s.actual,
        s.technique || "", s.focus == null ? "" : s.focus, s.nextReview || "", s.reviewDone ? "sim" : "não"]);
    });
    return rows.map(function (row) { return row.map(csvCell).join(";"); }).join("\r\n");
  }
  function formatMinutes(minutes) {
    var n = positiveInt(minutes, 1000000);
    if (n < 60) { return n + " min"; }
    var h = Math.floor(n / 60); var m = n % 60;
    return m ? h + " h " + m + " min" : h + " h";
  }
  return { escapeHtml: escapeHtml, cleanText: cleanText, isValidDate: isValidDate, addDays: addDays,
    diffDays: diffDays, weekRange: weekRange, normalizeIntervals: normalizeIntervals,
    suggestReviews: suggestReviews, validateSubject: validateSubject, validateSession: validateSession,
    weeklyProgress: weeklyProgress, studyStreak: studyStreak, overdueReviews: overdueReviews,
    upcomingReviews: upcomingReviews, summary: summary, toCSV: toCSV, formatMinutes: formatMinutes,
    subjectName: subjectName };
});
