"use strict";
const assert = require("node:assert/strict");
const core = require("../assets/core.js");
let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log("ok " + passed + " - " + name); }

const subjects = [
  { id: "mat", name: "Matemática", weeklyGoal: 300 },
  { id: "por", name: "Português", weeklyGoal: 180 }
];
const sessions = [
  { id: "1", date: "2026-12-07", subjectId: "mat", topic: "Funções", status: "realizada", planned: 60, actual: 90, technique: "Questões", focus: 4, nextReview: "2026-12-08", reviewDone: false },
  { id: "2", date: "2026-12-08", subjectId: "mat", topic: "Geometria", status: "realizada", planned: 60, actual: 60, technique: "Resumo", focus: 5, nextReview: "2026-12-15", reviewDone: false },
  { id: "3", date: "2026-12-09", subjectId: "por", topic: "Crase", status: "realizada", planned: 45, actual: 45, technique: "Leitura", focus: 3, nextReview: "2026-12-10", reviewDone: true },
  { id: "4", date: "2026-12-11", subjectId: "por", topic: "Redação", status: "planejada", planned: 90, actual: 0, technique: "", focus: null, nextReview: "", reviewDone: false }
];

test("escape de HTML", () => assert.equal(core.escapeHtml('<img src=x onerror="a">'), "&lt;img src=x onerror=&quot;a&quot;&gt;"));
test("data válida e inválida", () => { assert.equal(core.isValidDate("2026-02-28"), true); assert.equal(core.isValidDate("2026-02-30"), false); });
test("soma de dias cruzando o mês", () => assert.equal(core.addDays("2026-12-28", 7), "2027-01-04"));
test("diferença de dias", () => assert.equal(core.diffDays("2026-12-08", "2026-12-10"), 2));
test("semana de segunda a domingo", () => assert.deepEqual(core.weekRange("2026-12-10"), { start: "2026-12-07", end: "2026-12-13" }));
test("intervalos limpos e ordenados", () => assert.deepEqual(core.normalizeIntervals("30, 1, 7, 7, 0, 999"), [1, 7, 30]));
test("revisões sugeridas pelos intervalos escolhidos", () => assert.deepEqual(core.suggestReviews("2026-12-10", [1, 7]), [{ days: 1, date: "2026-12-11" }, { days: 7, date: "2026-12-17" }]));
test("matéria válida", () => assert.equal(core.validateSubject({ name: " História ", weeklyGoal: 120 }).value.name, "História"));
test("matéria sem meta é recusada", () => assert.equal(core.validateSubject({ name: "História", weeklyGoal: 0 }).ok, false));
test("sessão realizada válida", () => assert.equal(core.validateSession({ date: "2026-12-10", subjectId: "mat", topic: "Funções", status: "realizada", planned: 60, actual: 50, focus: 4 }, subjects).ok, true));
test("sessão com matéria desconhecida é recusada", () => assert.equal(core.validateSession({ date: "2026-12-10", subjectId: "x", topic: "A", planned: 30 }, subjects).ok, false));
test("realizada sem minutos reais é recusada", () => assert.equal(core.validateSession({ date: "2026-12-10", subjectId: "mat", topic: "A", status: "realizada", planned: 30, actual: 0 }, subjects).ok, false));
test("foco fora de 1 a 5 é recusado", () => assert.equal(core.validateSession({ date: "2026-12-10", subjectId: "mat", topic: "A", status: "realizada", actual: 30, focus: 9 }, subjects).ok, false));
test("planejada zera minutos reais e foco", () => { const v = core.validateSession({ date: "2026-12-11", subjectId: "mat", topic: "A", status: "planejada", planned: 30, actual: 99, focus: 5 }, subjects).value; assert.equal(v.actual, 0); assert.equal(v.focus, null); });
test("progresso semanal por matéria", () => { const p = core.weeklyProgress(subjects, sessions, "2026-12-10"); assert.equal(p[0].done, 150); assert.equal(p[0].percent, 50); assert.equal(p[0].remaining, 150); assert.equal(p[1].planned, 135); });
test("progresso não passa de 100 por cento", () => assert.equal(core.weeklyProgress([{ id: "a", name: "A", weeklyGoal: 30 }], [{ subjectId: "a", date: "2026-12-08", status: "realizada", actual: 90, planned: 30 }], "2026-12-10")[0].percent, 100));
test("sequência de dias estudados", () => assert.equal(core.studyStreak(sessions, "2026-12-10"), 3));
test("sequência quebra com dia sem estudo", () => assert.equal(core.studyStreak(sessions, "2026-12-12"), 0));
test("revisões vencidas ignoram revisão feita", () => { const o = core.overdueReviews(sessions, subjects, "2026-12-10"); assert.equal(o.length, 1); assert.equal(o[0].daysLate, 2); });
test("próximas revisões ordenadas", () => assert.equal(core.upcomingReviews(sessions, subjects, "2026-12-10")[0].nextReview, "2026-12-15"));
test("resumo geral", () => { const s = core.summary(subjects, sessions, "2026-12-10"); assert.equal(s.totalMinutes, 195); assert.equal(s.doneSessions, 3); assert.equal(s.averageFocus, 4); });
test("CSV com cabeçalho e matéria", () => { const csv = core.toCSV(subjects, sessions); assert.match(csv, /Minutos reais/); assert.match(csv, /Matemática/); });
test("CSV neutraliza fórmula", () => assert.match(core.toCSV(subjects, [{ date: "2026-12-10", subjectId: "mat", topic: "=SOMA(A1)", status: "planejada", planned: 1, actual: 0 }]), /"'=SOMA/));
test("formato de minutos", () => { assert.equal(core.formatMinutes(45), "45 min"); assert.equal(core.formatMinutes(150), "2 h 30 min"); });

console.log("\n" + passed + "/" + passed + " testes passaram.");
