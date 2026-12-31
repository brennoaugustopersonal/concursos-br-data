/**
 * Exemplo de uso da API JS. Rode da raiz do repositório:
 *   node examples/uso.mjs
 */
import { readFileSync } from "node:fs";
import {
  buscar, filtrar, proximasProvas, inscricoesAbertasEm, estatisticas,
} from "../src/index.js";

const editais = JSON.parse(
  readFileSync(new URL("../data/editais.json", import.meta.url), "utf8"));

console.log("Estatísticas:", estatisticas(editais));
console.log("\nBusca 'guarda imperatriz':",
  buscar(editais, "guarda imperatriz").map((e) => e.id));
console.log("Com edital publicado:",
  filtrar(editais, { status: "edital_publicado" }).map((e) => e.id));
console.log("Provas a partir de 2027-01-01:",
  proximasProvas(editais, "2027-01-01").map((e) => `${e.orgao_sigla} ${e.data_prova}`));
console.log("Inscrições abertas em 2027-01-20:",
  inscricoesAbertasEm(editais, "2027-01-20").map((e) => e.orgao_sigla));
console.log("\nLembrete: confira sempre a fonte oficial de cada ficha.");
