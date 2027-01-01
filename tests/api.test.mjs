import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  normalizar, buscar, filtrar, porId, listarBancas, listarCargos,
  proximasProvas, inscricoesAbertasEm, inscricoesEncerrandoEm, estatisticas,
} from "../src/index.js";

const editais = JSON.parse(
  readFileSync(new URL("../data/editais.json", import.meta.url), "utf8"));

test("dataset carrega e tem as fichas esperadas", () => {
  assert.ok(editais.length >= 4);
  assert.ok(porId(editais, "gmi-imperatriz-2026-guarda-municipal"));
  assert.ok(porId(editais, "pc-to-2026-oficial-investigador"));
  assert.equal(porId(editais, "nao-existe"), null);
});

test("normalizar remove acentos e caixa", () => {
  assert.equal(normalizar("Polícia ÍMPAR"), "policia impar");
  assert.equal(normalizar(null), "");
});

test("buscar casa todos os termos, sem acento", () => {
  assert.deepEqual(
    buscar(editais, "guarda imperatriz").map((e) => e.id),
    ["gmi-imperatriz-2026-guarda-municipal"]);
  // "policia" + "federal" aparece na PF e na PRF (Polícia Rodoviária Federal)
  assert.deepEqual(buscar(editais, "policia federal").map((e) => e.orgao_sigla).sort(),
    ["PF", "PRF"]);
  assert.deepEqual(buscar(editais, "rodoviaria").map((e) => e.orgao_sigla), ["PRF"]);
  assert.equal(buscar(editais, "").length, editais.length);
  assert.equal(buscar(editais, "termo-que-nao-existe").length, 0);
});

test("buscar normaliza caixa, acentos e espaços entre termos", () => {
  const fichas = [
    { id: "a", orgao: "Polícia Federal", cargo: "Agente" },
    { id: "b", orgao: "Polícia Civil", cargo: "Agente" },
  ];
  assert.deepEqual(buscar(fichas, "  FEDERAL   POLICIA  ").map((e) => e.id), ["a"]);
  assert.deepEqual(buscar(fichas, "inexistente"), []);
});

test("filtrar combina uf, status e banca sem distinguir caixa e acentos", () => {
  const fichas = [
    { id: "a", uf: "SP", status: "aberto", banca: "Fundação Alfa" },
    { id: "b", uf: "SP", status: "fechado", banca: "Fundação Alfa" },
    { id: "c", uf: "RJ", status: "aberto", banca: null },
  ];
  assert.deepEqual(filtrar(fichas, { uf: "sp", status: "ABERTO", banca: "fundacao" })
    .map((e) => e.id), ["a"]);
});

test("filtrar por uf/status/esfera", () => {
  assert.deepEqual(filtrar(editais, { uf: "ma" }).map((e) => e.orgao_sigla), ["GMI"]);
  assert.equal(filtrar(editais, { status: "sem_edital" }).length, 2);
  assert.equal(filtrar(editais, { esfera: "federal" }).length, 2);
  assert.equal(filtrar(editais, { uf: "MA", status: "sem_edital" }).length, 0);
});

test("filtrar por banca (substring) e salário mínimo; null não casa", () => {
  assert.deepEqual(filtrar(editais, { banca: "cebraspe" }).map((e) => e.orgao_sigla), ["PC-TO"]);
  assert.deepEqual(filtrar(editais, { salarioMinimo: 5000 }).map((e) => e.orgao_sigla), ["PC-TO"]);
  assert.equal(filtrar(editais, { vagasMinimas: 1 }).length, 2);
});

test("filtrar por janela de prova", () => {
  assert.deepEqual(
    filtrar(editais, { provaDe: "2027-04-01", provaAte: "2027-04-30" })
      .map((e) => e.orgao_sigla),
    ["GMI", "PC-TO"]);
  assert.equal(filtrar(editais, { provaAte: "2027-01-01" }).length, 0);
});

test("listarBancas e listarCargos ignoram null", () => {
  const bancas = listarBancas(editais);
  assert.ok(bancas.some((b) => b.nome === "Cebraspe" && b.total_editais === 1));
  assert.ok(bancas.every((b) => b.nome));
  const cargos = listarCargos(editais);
  assert.ok(cargos.some((c) => c.cargo === "Guarda Municipal"));
  assert.ok(cargos.every((c) => c.cargo));
});

test("proximasProvas ordena e respeita a referência", () => {
  assert.deepEqual(
    proximasProvas(editais, "2027-01-01").map((e) => e.data_prova),
    ["2027-04-04", "2027-04-25"]);
  assert.equal(proximasProvas(editais, "2028-01-01").length, 0);
});

test("inscricoesAbertasEm usa a janela início–fim", () => {
  assert.deepEqual(
    inscricoesAbertasEm(editais, "2027-01-20").map((e) => e.orgao_sigla).sort(),
    ["GMI", "PC-TO"]);
  assert.deepEqual(
    inscricoesAbertasEm(editais, "2027-02-15").map((e) => e.orgao_sigla),
    ["GMI"]);
  assert.equal(inscricoesAbertasEm(editais, "2026-12-30").length, 0);
});

test("inscricoesEncerrandoEm inclui os extremos, ordena e ignora null", () => {
  const ficha = (id, fim) => ({ id, inscricoes: { inicio: null, fim } });
  const fichas = [
    ficha("oito-dias", "2027-01-05"), ficha("sete-dias", "2027-01-04"),
    ficha("ontem", "2026-12-27"), ficha("hoje", "2026-12-28"),
    ficha("sem-data", null), { id: "sem-inscricoes" },
  ];
  const antes = JSON.stringify(fichas);
  const ids = (...args) => inscricoesEncerrandoEm(fichas, ...args).map((e) => e.id);
  assert.deepEqual(ids(7, "2026-12-28"), ["hoje", "sete-dias"]);
  assert.deepEqual(ids(undefined, "2026-12-28"), ["hoje", "sete-dias"]);
  assert.deepEqual(ids(0, "2026-12-28"), ["hoje"]);
  assert.deepEqual(ids(8, "2026-12-28"), ["hoje", "sete-dias", "oito-dias"]);
  assert.deepEqual(ids(7, "2028-01-01"), []);
  assert.equal(JSON.stringify(fichas), antes);
});

test("estatisticas soma só vagas conhecidas", () => {
  const s = estatisticas(editais);
  assert.equal(s.total, editais.length);
  assert.equal(s.vagasImediatasConhecidas, 30 + 323);
  assert.equal(s.porStatus.sem_edital, 2);
  assert.equal(s.atualizadoEm, "2026-12-30");
});

test("funções não mutam a entrada", () => {
  const antes = JSON.stringify(editais);
  buscar(editais, "guarda");
  filtrar(editais, { uf: "MA" });
  proximasProvas(editais, "2027-01-01");
  assert.equal(JSON.stringify(editais), antes);
});
